/**
 * POST /api/bookings/cancel/[token]
 * 
 * Process a booking cancellation request
 * - Validates token
 * - Updates Google Calendar event with cancellation reason
 * - Updates booking status to cancelled in database
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { createDB } from '@/lib/db';
import { ensureValidToken } from '@/lib/token-manager';
import { updateCalendarEvent, getCalendarEvents } from '@/lib/google-calendar';
import { isValidTokenFormat } from '@/lib/booking-tokens';
import type {
  CancelBookingRequest,
  CancelBookingResponse,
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
    const body = (await request.json()) as CancelBookingRequest;
    const { reason } = body;

    // Validate required fields
    if (!reason) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Missing required field: reason' },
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

    // Get database
    const { env } = await getCloudflareContext();
    if (!env.DB) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Database not configured' },
        { status: 500 }
      );
    }

    const db = createDB(env.DB);

    // Find booking by cancel token
    const booking = await db.bookings.getBookingByToken(token, 'cancel');
    if (!booking) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Booking not found or token is invalid' },
        { status: 404 }
      );
    }

    // Check if booking is already cancelled
    if (booking.status === 'cancelled') {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Booking is already cancelled' },
        { status: 400 }
      );
    }

    // Allow cancellation even if booking is in the past
    // (user might want to cancel to remove it from calendar)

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

    // Get the current event to preserve relevant parts of the description
    const startOfDay = new Date(booking.start_time * 1000);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(booking.start_time * 1000);
    endOfDay.setHours(23, 59, 59, 999);

    const events = await getCalendarEvents(
      startOfDay.toISOString(),
      endOfDay.toISOString(),
      accessToken
    );

    const currentEvent = events.find(e => e.id === booking.google_event_id);
    
    // Build updated description with cancellation reason
    let updatedDescription = currentEvent?.description || '';
    
    // Remove old reschedule/cancel links if they exist
    const linksIndex = updatedDescription.indexOf('\n\n---\nManage your booking:');
    if (linksIndex !== -1) {
      updatedDescription = updatedDescription.substring(0, linksIndex);
    }

    // Append cancellation information
    updatedDescription += `

---
❌ CANCELLED
Reason: ${reason.trim()}`;

    // Update the event summary to indicate cancellation
    const cancelledSummary = `[CANCELLED] ${currentEvent?.summary || 'Meeting'}`;

    // Update Google Calendar event
    console.log('Updating Google Calendar event with cancellation...');
    await updateCalendarEvent(
      booking.google_event_id,
      {
        summary: cancelledSummary,
        description: updatedDescription,
      },
      accessToken
    );

    console.log('Google Calendar event updated successfully');

    // Update booking status in database
    const updatedBooking = await db.bookings.cancelBooking(booking.id, reason.trim());

    console.log('Booking cancelled successfully:', updatedBooking.id);

    const response: CancelBookingResponse = {
      success: true,
      booking: updatedBooking,
      message: 'Booking cancelled successfully. All attendees have been notified.',
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Error cancelling booking:', error);

    if (error instanceof Error) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Failed to cancel booking', details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json<BookingErrorResponse>(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

