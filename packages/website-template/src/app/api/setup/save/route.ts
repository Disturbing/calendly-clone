import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { createDB } from '@/lib/db';
import type { WeeklyAvailability } from '@/types/availability';

export interface SaveSetupRequest {
  weeklyAvailability: WeeklyAvailability;
  slotDuration: 15 | 30 | 60;
  timezone: string;
}

/**
 * Save availability configuration and booking settings
 * Note: No auth required for Phase 2 - single admin system
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as SaveSetupRequest;
    const { weeklyAvailability, slotDuration, timezone } = body;

    // Validate request
    if (!weeklyAvailability || !slotDuration || !timezone) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Get database from Cloudflare context
    const { env } = await getCloudflareContext();
    const dbClient = createDB(env.DB);

    // Get the admin (single-admin system)
    const admin = await dbClient.admin.getAdmin();
    
    if (!admin) {
      return NextResponse.json(
        { error: 'Admin not found. Please complete Google OAuth first.' },
        { status: 404 }
      );
    }

    // Update admin timezone if changed
    if (admin.timezone !== timezone) {
      await dbClient.admin.updateAdmin(admin.id, { timezone });
    }

    // Convert weekly availability to database format
    const availabilityRanges = Object.entries(weeklyAvailability).flatMap(
      ([day, ranges]) =>
        ranges.map((range: { start_time: string; end_time: string }) => ({
          admin_id: admin.id,
          day_of_week: parseInt(day, 10),
          start_time: range.start_time,
          end_time: range.end_time,
        }))
    );

    // Save availability (replaces existing)
    if (availabilityRanges.length > 0) {
      await dbClient.availability.bulkCreateAvailability(admin.id, availabilityRanges);
    }

    // Check if booking settings exist
    const existingSettings = await dbClient.bookingSettings.getSettingsForAdmin(admin.id);

    if (existingSettings) {
      // Update existing settings
      await dbClient.bookingSettings.updateSettings(admin.id, slotDuration);
    } else {
      // Create new settings
      await dbClient.bookingSettings.createSettings({
        admin_id: admin.id,
        slot_duration: slotDuration,
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Setup saved successfully',
    });
  } catch (error) {
    console.error('Failed to save setup:', error);
    return NextResponse.json(
      { error: 'Failed to save setup configuration' },
      { status: 500 }
    );
  }
}

export const runtime = 'edge';
