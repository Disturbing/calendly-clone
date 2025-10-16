/**
 * POST /api/bookings/create
 * 
 * Create a new booking with intelligent conflict resolution
 * 
 * Process:
 * 1. Validate booking request
 * 2. Check minimum notice requirement
 * 3. Ensure valid admin token
 * 4. Create Google Calendar event with conflict resolution
 * 5. Store booking in database
 * 6. Return success (Google sends email invite automatically)
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { createDB } from '@/lib/db';
import { ensureValidToken } from '@/lib/token-manager';
import { createBookingWithConflictResolution, ConflictError } from '@/lib/conflict-resolution';
import { validateSlotBookable } from '@/lib/availability';
import { generateBookingTokens } from '@/lib/booking-tokens';
import type {
  CreateBookingRequest,
  CreateBookingResponse,
  BookingErrorResponse,
} from '@/types/booking';

export const runtime = 'edge';

/**
 * Validate email format
 */
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export async function POST(request: NextRequest) {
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

    // Parse request body
    const body = (await request.json()) as CreateBookingRequest;
    const { guestName, guestEmail, startTime, endTime, timezone, notes, additionalGuests } = body;

    // Validate required fields
    if (!guestName || !guestEmail || !startTime || !endTime || !timezone) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Missing required fields: guestName, guestEmail, startTime, endTime, timezone' },
        { status: 400 }
      );
    }

    // Validate email format
    if (!isValidEmail(guestEmail)) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Invalid email address' },
        { status: 400 }
      );
    }

    // Validate guest name
    if (guestName.trim().length < 2) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Name must be at least 2 characters' },
        { status: 400 }
      );
    }

    // Validate additional guest emails
    if (additionalGuests && additionalGuests.length > 0) {
      for (const guestEmail of additionalGuests) {
        const trimmedEmail = guestEmail.trim();
        if (trimmedEmail && !isValidEmail(trimmedEmail)) {
          return NextResponse.json<BookingErrorResponse>(
            { error: `Invalid additional guest email: ${trimmedEmail}` },
            { status: 400 }
          );
        }
      }
    }

    // Validate timestamps
    if (startTime >= endTime) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Start time must be before end time' },
        { status: 400 }
      );
    }

    // Get admin
    const admin = await db.admin.getAdmin();
    if (!admin) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Admin not configured. Please complete setup.' },
        { status: 404 }
      );
    }

    // Get booking configuration
    const bookingConfig = await db.bookingConfig.getOrCreateConfig(admin.id);

    // Check if slot is still bookable (minimum notice, maximum window)
    const validation = validateSlotBookable(
      startTime,
      bookingConfig.min_notice_hours,
      bookingConfig.max_days_ahead
    );
    if (!validation.isValid) {
      return NextResponse.json<BookingErrorResponse>(
        { error: validation.error || 'Slot is not bookable' },
        { status: 400 }
      );
    }

    // Ensure valid access token
    const accessToken = await ensureValidToken(env.DB as D1Database);

    // Convert timestamps to ISO strings for Google Calendar
    const startISO = new Date(startTime * 1000).toISOString();
    const endISO = new Date(endTime * 1000).toISOString();

    // Prepare attendees list (primary guest + additional guests)
    const attendees: Array<{ email: string; displayName?: string }> = [
      { email: guestEmail, displayName: guestName }
    ];

    // Add additional guests if provided
    if (additionalGuests && additionalGuests.length > 0) {
      additionalGuests.forEach((email) => {
        if (email.trim()) {
          attendees.push({ email: email.trim() });
        }
      });
    }

    // Generate secure tokens for reschedule and cancel links
    const tokens = generateBookingTokens();

    // Get base URL from request for calendar invite links
    const baseUrl = new URL(request.url).origin;

    // Create booking with conflict resolution
    console.log('Creating booking with conflict resolution...');
    const result = await createBookingWithConflictResolution(
      {
        summary: `Meeting with ${guestName}`,
        description: notes || undefined,
        start: startISO,
        end: endISO,
        attendees,
        timezone: admin.timezone,
      },
      accessToken,
      baseUrl,
      tokens
    );

    console.log('Booking created successfully in Google Calendar');

    // Serialize additional guests as JSON
    const additionalGuestsJson = additionalGuests && additionalGuests.length > 0
      ? JSON.stringify(additionalGuests.filter((email) => email.trim()))
      : null;

    // Store booking in database
    const booking = await db.bookings.createBooking({
      admin_id: admin.id,
      guest_name: guestName,
      guest_email: guestEmail,
      start_time: startTime,
      end_time: endTime,
      timezone,
      notes: notes || undefined,
      additional_guests: additionalGuestsJson || undefined,
    });

    // Update booking with Google event ID
    let updatedBooking = await db.bookings.updateBookingWithGoogleEventId(
      booking.id,
      result.event.id
    );

    // Update booking with tokens
    updatedBooking = await db.bookings.updateBookingWithTokens(
      booking.id,
      tokens.rescheduleToken,
      tokens.cancelToken
    );

    console.log('Booking stored in database:', updatedBooking.id);

    const response: CreateBookingResponse = {
      success: true,
      booking: updatedBooking,
      googleEventId: result.event.id,
      message: 'Booking confirmed! A calendar invite has been sent to your email.',
    };

    return NextResponse.json(response, { status: 201 });
  } catch (error) {
    console.error('Error creating booking:', error);

    // Handle conflict errors gracefully
    if (error instanceof ConflictError) {
      return NextResponse.json<BookingErrorResponse>(
        { error: error.message },
        { status: 409 }
      );
    }

    // Handle other errors
    if (error instanceof Error) {
      return NextResponse.json<BookingErrorResponse>(
        { error: 'Failed to create booking', details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json<BookingErrorResponse>(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

