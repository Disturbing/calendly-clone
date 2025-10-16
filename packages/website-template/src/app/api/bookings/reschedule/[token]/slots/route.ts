/**
 * GET /api/bookings/reschedule/[token]/slots
 * 
 * Query available slots for rescheduling a booking
 * Similar to regular slots endpoint but:
 * - Requires valid reschedule token
 * - Excludes the current booking's time from busy times
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { createDB } from '@/lib/db';
import { ensureValidToken } from '@/lib/token-manager';
import { getFreeBusy } from '@/lib/google-calendar';
import {
  calculateAvailableSlots,
  filterByMinNotice,
  formatTimeSlot,
} from '@/lib/availability';
import { isValidTokenFormat } from '@/lib/booking-tokens';
import type { AvailableSlotsResponse, BookingErrorResponse } from '@/types/booking';

export const runtime = 'edge';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;

    // Validate token format
    if (!isValidTokenFormat(token)) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Invalid token format' },
        { status: 400 }
      );
    }

    // Get database
    const { env } = await getCloudflareContext();
    if (!env.DB) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Database not configured' },
        { status: 500 }
      );
    }

    const db = createDB(env.DB);

    // Find booking by reschedule token
    const booking = await db.bookings.getBookingByToken(token, 'reschedule');
    if (!booking) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Booking not found or token is invalid' },
        { status: 404 }
      );
    }

    // Check if booking is cancelled
    if (booking.status === 'cancelled') {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Cannot reschedule a cancelled booking' },
        { status: 400 }
      );
    }

    // Check if booking is in the past
    const now = Math.floor(Date.now() / 1000);
    if (booking.start_time < now) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Cannot reschedule a booking that has already passed' },
        { status: 400 }
      );
    }

    // Parse date parameter
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date'); // YYYY-MM-DD format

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

    // Get admin
    const admin = await db.admin.getAdmin();
    if (!admin) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Admin not configured' },
        { status: 404 }
      );
    }

    // Get booking configuration
    const bookingConfig = await db.bookingConfig.getOrCreateConfig(admin.id);

    // Check if date is within bookable range
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const requestedDate = new Date(date);
    requestedDate.setHours(0, 0, 0, 0);

    if (requestedDate < today) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Cannot book dates in the past' },
        { status: 400 }
      );
    }

    const maxBookableDate = new Date(today);
    maxBookableDate.setDate(maxBookableDate.getDate() + bookingConfig.max_days_ahead);

    if (requestedDate > maxBookableDate) {
      return NextResponse.json<BookingErrorResponse>(
        { error: `Bookings are only allowed up to ${bookingConfig.max_days_ahead} days in advance` },
        { status: 400 }
      );
    }

    // Get availability rules
    const availabilityRules = await db.availability.getAvailabilityForAdmin(admin.id);
    if (availabilityRules.length === 0) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'No availability configured' },
        { status: 404 }
      );
    }

    // Get booking settings
    const settings = await db.bookingSettings.getSettingsForAdmin(admin.id);
    const slotDuration = settings?.slot_duration || 15;

    // Ensure valid access token
    const accessToken = await ensureValidToken(env.DB as D1Database);

    // Query Google Calendar for busy times
    const startOfDay = new Date(date + 'T00:00:00');
    const endOfDay = new Date(date + 'T23:59:59');

    const freeBusyResponse = await getFreeBusy(
      startOfDay.toISOString(),
      endOfDay.toISOString(),
      accessToken
    );

    let busyTimes = freeBusyResponse.calendars.primary?.busy || [];

    // IMPORTANT: Exclude the current booking's time slot from busy times
    // This allows the user to reschedule to the same time if desired
    const bookingStartISO = new Date(booking.start_time * 1000).toISOString();
    const bookingEndISO = new Date(booking.end_time * 1000).toISOString();

    busyTimes = busyTimes.filter((busy) => {
      // Keep busy time if it doesn't overlap with current booking
      return !(busy.start === bookingStartISO && busy.end === bookingEndISO);
    });

    // Calculate available slots
    let slots = calculateAvailableSlots(
      date,
      availabilityRules,
      busyTimes,
      slotDuration,
      admin.timezone
    );

    // Filter by minimum notice requirement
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

    return NextResponse.json(response);
  } catch (error) {
    console.error('Error fetching reschedule slots:', error);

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

