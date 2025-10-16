/**
 * GET /api/admin/bookings
 * 
 * Fetch all bookings for the admin
 * Supports filtering by status and date range
 * Requires authentication
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { createDB } from '@/lib/db';
import { withAuth } from '@/lib/auth-middleware';

export const runtime = 'edge';

export const GET = withAuth(async (request, session) => {
  try {
    const { env } = await getCloudflareContext();
    if (!env.DB) {
      return NextResponse.json(
        { error: 'Database not configured' },
        { status: 500 }
      );
    }

    const db = createDB(env.DB);
    
    // Get the admin
    const admin = await db.admin.getAdmin();
    if (!admin) {
      return NextResponse.json(
        { error: 'Admin not found' },
        { status: 404 }
      );
    }

    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status'); // 'confirmed', 'cancelled', or 'all'
    const from = searchParams.get('from'); // Unix timestamp
    const to = searchParams.get('to'); // Unix timestamp

    // Get bookings for admin
    let bookings = await db.bookings.getBookingsForAdmin(admin.id);

    // Filter by status if provided
    if (status && status !== 'all') {
      bookings = bookings.filter((booking) => booking.status === status);
    }

    // Filter by date range if provided
    if (from) {
      const fromTimestamp = parseInt(from);
      bookings = bookings.filter((booking) => booking.start_time >= fromTimestamp);
    }

    if (to) {
      const toTimestamp = parseInt(to);
      bookings = bookings.filter((booking) => booking.start_time <= toTimestamp);
    }

    // Sort by start time (ascending - soonest first)
    bookings.sort((a, b) => a.start_time - b.start_time);

    return NextResponse.json({
      bookings,
      count: bookings.length,
    });
  } catch (error) {
    console.error('Failed to get bookings:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve bookings' },
      { status: 500 }
    );
  }
});

