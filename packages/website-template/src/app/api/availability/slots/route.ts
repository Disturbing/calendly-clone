/**
 * GET /api/availability/slots
 * 
 * Query available booking slots for a specific date
 * Takes into account:
 * - Admin's weekly availability configuration
 * - Existing calendar events (busy times)
 * - Minimum notice requirement (6 hours)
 * - Maximum booking window (21 days)
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { createDB } from '@/lib/db';
import { ensureValidToken } from '@/lib/token-manager';
import { getFreeBusy } from '@/lib/google-calendar';
import {
  calculateAvailableSlots,
  filterByMinNotice,
  isDateBookable,
  formatTimeSlot,
} from '@/lib/availability';
import type { AvailableSlotsResponse, BookingErrorResponse } from '@/types/booking';

export const runtime = 'edge';

export async function GET(request: NextRequest) {
  try {
    // Get D1 database from Cloudflare context
    const { env } = await getCloudflareContext();
    if (!env.DB) {
      console.error('D1 database not available');
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Database not configured' },
        { status: 500 }
      );
    }

    const db = createDB(env.DB);

    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date'); // YYYY-MM-DD format

    // Validate date parameter
    if (!date) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Missing required parameter: date (YYYY-MM-DD)' },
        { status: 400 }
      );
    }

    // Validate date format
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(date)) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Invalid date format. Use YYYY-MM-DD' },
        { status: 400 }
      );
    }

    // Get booking configuration to check date range (need to move this before admin check later)
    // For now, we'll do a quick check with default value and verify properly after getting config
    const tempDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const maxDate = new Date(today);
    maxDate.setDate(maxDate.getDate() + 21); // Temporary default, will be checked properly below
    
    if (tempDate < today) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Cannot book dates in the past' },
        { status: 400 }
      );
    }

    // Get admin (single-admin system)
    const admin = await db.admin.getAdmin();
    if (!admin) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Admin not configured. Please complete setup.' },
        { status: 404 }
      );
    }

    // Get booking configuration (dynamic settings)
    const bookingConfig = await db.bookingConfig.getOrCreateConfig(admin.id);

    // Now check if date is within the configured bookable range
    const requestedDate = new Date(date);
    requestedDate.setHours(0, 0, 0, 0);
    const maxBookableDate = new Date(today);
    maxBookableDate.setDate(maxBookableDate.getDate() + bookingConfig.max_days_ahead);
    
    if (requestedDate > maxBookableDate) {
      return NextResponse.json<BookingErrorResponse>(
        { error: `Bookings are only allowed up to ${bookingConfig.max_days_ahead} days in advance` },
        { status: 400 }
      );
    }

    // Get admin's availability rules
    const availabilityRules = await db.availability.getAvailabilityForAdmin(admin.id);
    if (availabilityRules.length === 0) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'No availability configured' },
        { status: 404 }
      );
    }

    // Get booking settings (slot duration)
    const settings = await db.bookingSettings.getSettingsForAdmin(admin.id);
    const slotDuration = settings?.slot_duration || 15;

    // Ensure we have a valid access token
    const accessToken = await ensureValidToken(env.DB as D1Database);

    // Create date range for FreeBusy query (full day in admin's timezone)
    const startOfDay = new Date(date + 'T00:00:00');
    const endOfDay = new Date(date + 'T23:59:59');

    // Query Google Calendar for busy times
    const freeBusyResponse = await getFreeBusy(
      startOfDay.toISOString(),
      endOfDay.toISOString(),
      accessToken
    );

    const busyTimes = freeBusyResponse.calendars.primary?.busy || [];

    // Calculate available slots
    let slots = calculateAvailableSlots(
      date,
      availabilityRules,
      busyTimes,
      slotDuration,
      admin.timezone
    );

    // Filter by minimum notice requirement (use dynamic config)
    slots = filterByMinNotice(slots, bookingConfig.min_notice_hours);

    // Format slots for response
    const formattedSlots = slots.map((slot) => ({
      startTime: slot.startTimestamp,
      endTime: slot.endTimestamp,
      startTimeFormatted: formatTimeSlot(slot, admin.timezone),
      endTimeFormatted: formatTimeSlot({ ...slot, start: slot.end }, admin.timezone),
      startISO: slot.startISO,
      endISO: slot.endISO,
    }));

    const response: AvailableSlotsResponse = {
      date,
      slots: formattedSlots,
      timezone: admin.timezone,
    };

    return NextResponse.json(response, {
      headers: {
        'Cache-Control': 'public, max-age=60', // Cache for 1 minute
      },
    });
  } catch (error) {
    console.error('Error fetching available slots:', error);

    if (error instanceof Error) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Failed to fetch available slots', details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json<BookingErrorResponse>(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

