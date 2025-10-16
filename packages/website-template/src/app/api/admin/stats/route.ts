/**
 * GET /api/admin/stats
 * 
 * Get booking statistics and analytics
 * Requires authentication
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { createDB } from '@/lib/db';
import { withAuth } from '@/lib/auth-middleware';

export const runtime = 'edge';

interface BookingStats {
  total: number;
  confirmed: number;
  cancelled: number;
  upcoming: number;
  past: number;
  thisWeek: number;
  thisMonth: number;
  averagePerWeek: number;
  mostPopularDays: Array<{ day: string; count: number }>;
  mostPopularTimes: Array<{ hour: number; count: number }>;
}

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

    // Get all bookings
    const allBookings = await db.bookings.getBookingsForAdmin(admin.id);

    const now = Math.floor(Date.now() / 1000);
    const weekAgo = now - 7 * 24 * 60 * 60;
    const monthAgo = now - 30 * 24 * 60 * 60;

    // Calculate statistics
    const stats: BookingStats = {
      total: allBookings.length,
      confirmed: allBookings.filter((b) => b.status === 'confirmed').length,
      cancelled: allBookings.filter((b) => b.status === 'cancelled').length,
      upcoming: allBookings.filter((b) => b.start_time >= now && b.status === 'confirmed').length,
      past: allBookings.filter((b) => b.start_time < now).length,
      thisWeek: allBookings.filter((b) => b.created_at >= weekAgo).length,
      thisMonth: allBookings.filter((b) => b.created_at >= monthAgo).length,
      averagePerWeek: 0,
      mostPopularDays: [],
      mostPopularTimes: [],
    };

    // Calculate average per week (if we have at least a week of data)
    if (allBookings.length > 0) {
      const oldestBooking = allBookings.reduce((oldest, booking) => 
        booking.created_at < oldest ? booking.created_at : oldest,
        allBookings[0].created_at
      );
      const weeksOfData = Math.max(1, (now - oldestBooking) / (7 * 24 * 60 * 60));
      stats.averagePerWeek = Math.round(allBookings.length / weeksOfData * 10) / 10;
    }

    // Most popular days of week
    const dayCount: Record<string, number> = {
      Sunday: 0,
      Monday: 0,
      Tuesday: 0,
      Wednesday: 0,
      Thursday: 0,
      Friday: 0,
      Saturday: 0,
    };
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    
    allBookings.forEach((booking) => {
      const date = new Date(booking.start_time * 1000);
      const dayName = dayNames[date.getDay()];
      dayCount[dayName]++;
    });

    stats.mostPopularDays = Object.entries(dayCount)
      .map(([day, count]) => ({ day, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);

    // Most popular hours
    const hourCount: Record<number, number> = {};
    for (let i = 0; i < 24; i++) {
      hourCount[i] = 0;
    }

    allBookings.forEach((booking) => {
      const date = new Date(booking.start_time * 1000);
      const hour = date.getHours();
      hourCount[hour]++;
    });

    stats.mostPopularTimes = Object.entries(hourCount)
      .map(([hour, count]) => ({ hour: parseInt(hour), count }))
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return NextResponse.json(stats);
  } catch (error) {
    console.error('Failed to get booking stats:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve statistics' },
      { status: 500 }
    );
  }
});

