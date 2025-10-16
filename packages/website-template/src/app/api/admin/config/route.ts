/**
 * GET/PUT /api/admin/config
 * 
 * Manage dynamic booking configuration settings
 * Requires authentication
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { createDB } from '@/lib/db';
import { withAuth } from '@/lib/auth-middleware';
import type { BookingConfig, UpdateBookingConfigData } from '@/types/booking-config';

export const runtime = 'edge';

/**
 * GET - Retrieve current booking configuration
 */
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
    
    // Get the admin's booking config
    const admin = await db.admin.getAdmin();
    if (!admin) {
      return NextResponse.json(
        { error: 'Admin not found' },
        { status: 404 }
      );
    }

    const config = await db.bookingConfig.getOrCreateConfig(admin.id);
    
    return NextResponse.json(config);
  } catch (error) {
    console.error('Failed to get booking config:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve booking configuration' },
      { status: 500 }
    );
  }
});

/**
 * PUT - Update booking configuration
 */
export const PUT = withAuth(async (request, session) => {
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

    // Parse request body
    const body = (await request.json()) as UpdateBookingConfigData;
    
    // Validate input
    if (body.max_days_ahead !== undefined) {
      if (typeof body.max_days_ahead !== 'number' || body.max_days_ahead < 1 || body.max_days_ahead > 365) {
        return NextResponse.json(
          { error: 'max_days_ahead must be between 1 and 365' },
          { status: 400 }
        );
      }
    }

    if (body.min_notice_hours !== undefined) {
      if (typeof body.min_notice_hours !== 'number' || body.min_notice_hours < 0 || body.min_notice_hours > 168) {
        return NextResponse.json(
          { error: 'min_notice_hours must be between 0 and 168 (1 week)' },
          { status: 400 }
        );
      }
    }

    if (body.buffer_time !== undefined) {
      if (typeof body.buffer_time !== 'number' || body.buffer_time < 0 || body.buffer_time > 120) {
        return NextResponse.json(
          { error: 'buffer_time must be between 0 and 120 minutes' },
          { status: 400 }
        );
      }
    }

    if (body.date_range_enabled !== undefined) {
      if (typeof body.date_range_enabled !== 'number' || (body.date_range_enabled !== 0 && body.date_range_enabled !== 1)) {
        return NextResponse.json(
          { error: 'date_range_enabled must be 0 or 1' },
          { status: 400 }
        );
      }
    }

    // Update config
    const updatedConfig = await db.bookingConfig.updateConfig(admin.id, body);
    
    return NextResponse.json(updatedConfig);
  } catch (error) {
    console.error('Failed to update booking config:', error);
    return NextResponse.json(
      { error: 'Failed to update booking configuration' },
      { status: 500 }
    );
  }
});

