/**
 * POST /api/admin/disconnect
 * 
 * Disconnects the admin's Google account by clearing all admin data
 * This allows re-authentication with updated permissions
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { createDB } from '@/lib/db';

export const runtime = 'edge';

export async function POST(request: NextRequest) {
  try {
    // Get D1 database from Cloudflare context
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
        { error: 'No admin found' },
        { status: 404 }
      );
    }

    // Delete all admin-related data
    // This will cascade delete availability and booking_settings
    await db.admin.deleteAdmin(admin.id);

    return NextResponse.json({ 
      success: true,
      message: 'Admin account disconnected successfully' 
    });
  } catch (error) {
    console.error('Error disconnecting admin:', error);
    return NextResponse.json(
      { error: 'Failed to disconnect admin account' },
      { status: 500 }
    );
  }
}

