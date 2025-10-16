/**
 * GET /api/bookings/verify-token
 * 
 * Verify a booking token and return booking details
 * Used to validate reschedule/cancel links before showing the form
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { createDB } from '@/lib/db';
import { isValidTokenFormat } from '@/lib/booking-tokens';
import type { BookingTokenVerification, BookingErrorResponse } from '@/types/booking';

export const runtime = 'edge';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');
    const action = searchParams.get('action');

    // Validate parameters
    if (!token || !action) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Missing required parameters: token and action' },
        { status: 400 }
      );
    }

    if (action !== 'reschedule' && action !== 'cancel') {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Invalid action. Must be "reschedule" or "cancel"' },
        { status: 400 }
      );
    }

    // Validate token format
    if (!isValidTokenFormat(token)) {
      return NextResponse.json<BookingTokenVerification>(
        { valid: false, error: 'Invalid token format' },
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

    // Find booking by token
    const booking = await db.bookings.getBookingByToken(token, action);

    if (!booking) {
      return NextResponse.json<BookingTokenVerification>(
        { valid: false, error: 'Booking not found or token is invalid' },
        { status: 404 }
      );
    }

    // Check if booking is cancelled (only matters for reschedule)
    if (action === 'reschedule' && booking.status === 'cancelled') {
      return NextResponse.json<BookingTokenVerification>(
        { valid: false, error: 'Cannot reschedule a cancelled booking' },
        { status: 400 }
      );
    }

    // Check if booking is in the past
    const now = Math.floor(Date.now() / 1000);
    if (booking.start_time < now) {
      return NextResponse.json<BookingTokenVerification>(
        { valid: false, error: 'Cannot modify a booking that has already passed' },
        { status: 400 }
      );
    }

    // Token is valid
    const response: BookingTokenVerification = {
      valid: true,
      booking,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Error verifying token:', error);
    return NextResponse.json<BookingErrorResponse>(
      { error: 'Failed to verify token', details: error instanceof Error ? error.message : undefined },
      { status: 500 }
    );
  }
}

