/**
 * POST /api/admin/bookings/sync
 * 
 * Sync bookings with Google Calendar
 * Checks event status, attendee responses, and deletion status
 * Can sync a specific booking or all bookings
 * Requires authentication
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { createDB } from '@/lib/db';
import { ensureValidToken } from '@/lib/token-manager';
import { syncBookingWithCalendar } from '@/lib/calendar-sync';
import { withAuth } from '@/lib/auth-middleware';

export const runtime = 'edge';

interface SyncBookingRequest {
  bookingId?: number; // If provided, sync only this booking
  syncAll?: boolean; // If true, sync all confirmed bookings
}

interface SyncBookingResponse {
  success: boolean;
  synced: number;
  errors: number;
  results: Array<{
    bookingId: number;
    status: string;
    message: string | null;
  }>;
}

export const POST = withAuth(async (request: NextRequest, session) => {
  try {
    const { env } = await getCloudflareContext();
    if (!env.DB) {
      return NextResponse.json(
        { error: 'Database not configured' },
        { status: 500 }
      );
    }

    const db = createDB(env.DB);
    const body = (await request.json()) as SyncBookingRequest;

    // Get admin and access token
    const admin = await db.admin.getAdmin();
    if (!admin) {
      return NextResponse.json(
        { error: 'Admin not found' },
        { status: 404 }
      );
    }

    const accessToken = await ensureValidToken(env.DB);

    let bookingsToSync = [];

    // Determine which bookings to sync
    if (body.bookingId) {
      // Sync specific booking
      const booking = await db.bookings.getBookingById(body.bookingId);
      if (!booking) {
        return NextResponse.json(
          { error: 'Booking not found' },
          { status: 404 }
        );
      }
      bookingsToSync = [booking];
    } else if (body.syncAll) {
      // Sync all confirmed bookings
      const allBookings = await db.bookings.getBookingsForAdmin(admin.id);
      bookingsToSync = allBookings.filter((b) => b.status === 'confirmed');
    } else {
      return NextResponse.json(
        { error: 'Must specify bookingId or syncAll' },
        { status: 400 }
      );
    }

    // Sync each booking
    const results: Array<{
      bookingId: number;
      status: string;
      message: string | null;
    }> = [];
    let synced = 0;
    let errors = 0;

    for (const booking of bookingsToSync) {
      try {
        const syncResult = await syncBookingWithCalendar(booking, accessToken);

        // Update booking in database with sync results
        await db.bookings.updateBookingSyncStatus(
          booking.id,
          syncResult.status,
          syncResult.message,
          syncResult.attendeeStatus ? JSON.stringify(syncResult.attendeeStatus) : null,
          syncResult.eventDeleted ? syncResult.lastSyncedAt : null
        );

        results.push({
          bookingId: booking.id,
          status: syncResult.status,
          message: syncResult.message,
        });

        if (syncResult.success) {
          synced++;
        } else {
          errors++;
        }
      } catch (error) {
        console.error(`Failed to sync booking ${booking.id}:`, error);
        results.push({
          bookingId: booking.id,
          status: 'error',
          message: error instanceof Error ? error.message : 'Unknown error',
        });
        errors++;
      }
    }

    const response: SyncBookingResponse = {
      success: errors === 0,
      synced,
      errors,
      results,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Sync bookings error:', error);
    return NextResponse.json(
      { error: 'Failed to sync bookings' },
      { status: 500 }
    );
  }
});

