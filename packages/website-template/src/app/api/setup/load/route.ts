import { NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { createDB } from '@/lib/db';
import type { WeeklyAvailability } from '@/types/availability';

export interface LoadSetupResponse {
  weeklyAvailability: WeeklyAvailability;
  slotDuration: 15 | 30 | 60;
  timezone: string;
  adminInfo: {
    email: string;
    name: string | null;
  };
}

/**
 * Load existing setup configuration
 * Note: No auth required for Phase 2 - single admin system
 */
export async function GET() {
  try {
    // Get database from Cloudflare context
    const { env } = await getCloudflareContext();
    const dbClient = createDB(env.DB);

    // Get the admin (single-admin system)
    const admin = await dbClient.admin.getAdmin();
    
    if (!admin) {
      return NextResponse.json(
        { error: 'Admin not found' },
        { status: 404 }
      );
    }

    // Get availability
    const availability = await dbClient.availability.getAvailabilityForAdmin(admin.id);
    
    // Convert to WeeklyAvailability format
    const weeklyAvailability: WeeklyAvailability = {};
    for (const range of availability) {
      if (!weeklyAvailability[range.day_of_week]) {
        weeklyAvailability[range.day_of_week] = [];
      }
      weeklyAvailability[range.day_of_week].push({
        start_time: range.start_time,
        end_time: range.end_time,
      });
    }

    // Get booking settings
    const settings = await dbClient.bookingSettings.getSettingsForAdmin(admin.id);

    const response: LoadSetupResponse = {
      weeklyAvailability,
      slotDuration: settings?.slot_duration || 30,
      timezone: admin.timezone,
      adminInfo: {
        email: admin.email,
        name: admin.name,
      },
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Failed to load setup:', error);
    return NextResponse.json(
      { error: 'Failed to load setup configuration' },
      { status: 500 }
    );
  }
}

export const runtime = 'edge';

