/**
 * POST /api/bookings/reschedule/[token]
 * 
 * Process a booking reschedule request
 * - Validates token and new time slot
 * - Updates Google Calendar event with new time + reason
 * - Updates booking in database with new tokens
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { createDB } from '@/lib/db';
import { ensureValidToken } from '@/lib/token-manager';
import { updateCalendarEvent, getCalendarEvents } from '@/lib/google-calendar';
import { validateSlotBookable } from '@/lib/availability';
import { isValidTokenFormat, generateBookingTokens } from '@/lib/booking-tokens';
import type {
  RescheduleBookingRequest,
  RescheduleBookingResponse,
  BookingErrorResponse,
} from '@/types/booking';

export const runtime = 'edge';

export async function POST(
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

    // Parse request body
    const body = (await request.json()) as RescheduleBookingRequest;
    const { startTime, endTime, timezone, reason } = body;

    // Validate required fields
    if (!startTime || !endTime || !timezone || !reason) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Missing required fields: startTime, endTime, timezone, reason' },
        { status: 400 }
      );
    }

    // Validate reason length
    if (reason.trim().length < 10) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Reason must be at least 10 characters' },
        { status: 400 }
      );
    }

    // Validate timestamps
    if (startTime >= endTime) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Start time must be before end time' },
        { status: 400 }
      );
    }

    // Check if slot is bookable (minimum notice, not in past, etc.)
    const validation = validateSlotBookable(startTime);
    if (!validation.isValid) {
      return NextResponse.json<BookingErrorResponse>(
        { error: validation.error || 'Time slot is not bookable' },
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

    // Check if booking has already passed
    const now = Math.floor(Date.now() / 1000);
    if (booking.start_time < now) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Cannot reschedule a booking that has already passed' },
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

    // Ensure valid access token
    const accessToken = await ensureValidToken(env.DB as D1Database);

    // Check if Google Calendar event exists
    if (!booking.google_event_id) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Google Calendar event ID not found' },
        { status: 500 }
      );
    }

    // Get the current event to preserve the description
    const startOfDay = new Date(startTime * 1000);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startTime * 1000);
    endOfDay.setHours(23, 59, 59, 999);

    const events = await getCalendarEvents(
      startOfDay.toISOString(),
      endOfDay.toISOString(),
      accessToken
    );

    const currentEvent = events.find(e => e.id === booking.google_event_id);
    
    // Build updated description with reschedule reason
    const originalTime = new Date(booking.start_time * 1000).toLocaleString('en-US', {
      timeZone: admin.timezone,
      dateStyle: 'full',
      timeStyle: 'short',
    });

    let updatedDescription = currentEvent?.description || '';
    
    // Remove old reschedule/cancel links if they exist
    const linksIndex = updatedDescription.indexOf('\n\n---\nManage your booking:');
    if (linksIndex !== -1) {
      updatedDescription = updatedDescription.substring(0, linksIndex);
    }

    // Generate new tokens for the rescheduled booking
    const newTokens = generateBookingTokens();

    // Get base URL from request
    const baseUrl = new URL(request.url).origin;

    // Append reschedule information and new links
    updatedDescription += `

---
RESCHEDULED from ${originalTime}
Reason: ${reason.trim()}

---
Manage your booking:
• Reschedule: ${baseUrl}/reschedule/${newTokens.rescheduleToken}
• Cancel: ${baseUrl}/cancel/${newTokens.cancelToken}`;

    // Convert timestamps to ISO strings
    const startISO = new Date(startTime * 1000).toISOString();
    const endISO = new Date(endTime * 1000).toISOString();

    // Update Google Calendar event
    console.log('Updating Google Calendar event...');
    await updateCalendarEvent(
      booking.google_event_id,
      {
        start: startISO,
        end: endISO,
        timezone: admin.timezone,
        description: updatedDescription,
      },
      accessToken
    );

    console.log('Google Calendar event updated successfully');

    // Update booking in database with new times, reason, and new tokens
    const updatedBooking = await db.bookings.updateBookingTimes(
      booking.id,
      startTime,
      endTime,
      reason.trim(),
      newTokens.rescheduleToken,
      newTokens.cancelToken,
      booking.rescheduled_from_id || booking.id // Track original booking
    );

    console.log('Booking rescheduled successfully:', updatedBooking.id);

    const response: RescheduleBookingResponse = {
      success: true,
      booking: updatedBooking,
      message: 'Booking rescheduled successfully! All attendees have been notified.',
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Error rescheduling booking:', error);

    if (error instanceof Error) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Failed to reschedule booking', details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json<BookingErrorResponse>(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

