/**
 * AI Find Slots API
 * 
 * Uses Anthropic Claude to parse user preferences and find optimal meeting times
 * Simpler than chat-based approach - direct request/response
 */

import { NextRequest, NextResponse } from 'next/server';
import { generateText } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { createDB } from '@/lib/db';
import { ensureValidToken } from '@/lib/token-manager';
import { getUserSession } from '@/lib/user-session';
import { decrypt } from '@/lib/encryption';
import { getFreeBusy } from '@/lib/google-calendar';
import { calculateAvailableSlots, formatDateYYYYMMDD } from '@/lib/availability';
import type { CommonSlot } from '@/types/ai-booking';
import type { BusyTime } from '@/lib/google-calendar';
import type { Availability } from '@/types/availability';

export const runtime = 'edge';

interface FindSlotsRequest {
  preference: string;
  guestName: string;
  guestEmail: string;
  excludeSlots?: Array<{ startTime: string; endTime: string }>;
}

/**
 * Select diverse slots that are spread across different days and times
 * Prioritizes variety over proximity
 */
function selectDiverseSlots(slots: CommonSlot[], count: number): CommonSlot[] {
  if (slots.length <= count) {
    return slots;
  }

  const selected: CommonSlot[] = [];
  const remaining = [...slots];

  // Always pick the first slot as a starting point
  selected.push(remaining[0]);
  remaining.splice(0, 1);

  while (selected.length < count && remaining.length > 0) {
    let bestSlot = remaining[0];
    let bestScore = 0;

    // Find the slot that is most different from already selected slots
    for (const candidate of remaining) {
      let score = 0;

      for (const selectedSlot of selected) {
        // Calculate diversity score based on:
        // 1. Different day (highest priority)
        const candidateDate = new Date(candidate.startTime);
        const selectedDate = new Date(selectedSlot.startTime);
        const daysDiff = Math.abs(candidateDate.getDate() - selectedDate.getDate());
        
        if (daysDiff > 0) {
          score += 1000 * daysDiff; // Heavily favor different days
        } else {
          // 2. If same day, prefer different time (at least 2 hours apart)
          const hoursDiff = Math.abs(candidateDate.getHours() - selectedDate.getHours());
          score += 100 * Math.min(hoursDiff, 8); // Cap at 8 hours
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestSlot = candidate;
      }
    }

    selected.push(bestSlot);
    remaining.splice(remaining.indexOf(bestSlot), 1);
  }

  return selected;
}

export async function POST(request: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDB(env.DB);
    
    // Check user session
    const userSession = await getUserSession();
    if (!userSession) {
      return NextResponse.json(
        { error: 'User not authenticated. Please connect your Google Calendar.' },
        { status: 401 }
      );
    }

    // Get admin
    const admin = await db.admin.getAdmin();
    if (!admin) {
      return NextResponse.json(
        { error: 'Admin not configured' },
        { status: 404 }
      );
    }

    // Parse request
    const body = await request.json() as FindSlotsRequest;
    const { preference, guestName, guestEmail, excludeSlots } = body;

    if (!preference || !guestName || !guestEmail) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Ensure excludeSlots is always an array
    const slotsToExclude = Array.isArray(excludeSlots) ? excludeSlots : [];

    console.log(`Finding slots, excluding ${slotsToExclude.length} previously shown slots`);

    // Decrypt user's access token
    const userAccessToken = await decrypt(userSession.accessToken);
    const adminAccessToken = await ensureValidToken(env.DB as D1Database);

    // Get availability, booking config, and settings
    const availabilityRules = await db.availability.getAvailabilityForAdmin(admin.id);
    const bookingSettings = await db.bookingSettings.getSettingsForAdmin(admin.id);
    const slotDuration = bookingSettings?.slot_duration || 30;

    // Use AI to parse the preference and determine date range
    const dateAnalysis = await generateText({
      model: anthropic('claude-3-5-haiku-20241022'),
      prompt: `Today is ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}.

User wants to schedule a meeting with this preference: "${preference}"

Parse this and return ONLY a JSON object with:
- startDate: YYYY-MM-DD format (start of search range)
- endDate: YYYY-MM-DD format (end of search range, max 14 days from start)
- preferredTimeOfDay: "morning", "afternoon", "evening", or "any"

Examples:
- "next week evenings" → startDate: next Monday, endDate: next Sunday, preferredTimeOfDay: "evening"
- "tomorrow afternoon" → startDate: tomorrow, endDate: tomorrow, preferredTimeOfDay: "afternoon"
- "any time this week" → startDate: today, endDate: end of this week, preferredTimeOfDay: "any"

Return ONLY valid JSON, no other text.`,
    });

    console.log('AI date analysis:', dateAnalysis.text);

    // Parse AI response
    const dateInfo = JSON.parse(dateAnalysis.text) as {
      startDate: string;
      endDate: string;
      preferredTimeOfDay: 'morning' | 'afternoon' | 'evening' | 'any';
    };

    // Get both calendars' busy times
    const startISO = new Date(dateInfo.startDate + 'T00:00:00').toISOString();
    const endISO = new Date(dateInfo.endDate + 'T23:59:59').toISOString();
    
    const [userFreeBusy, adminFreeBusy] = await Promise.all([
      getFreeBusy(startISO, endISO, userAccessToken, 'primary'),
      getFreeBusy(startISO, endISO, adminAccessToken, 'primary'),
    ]);

    const userBusyTimes = userFreeBusy.calendars['primary']?.busy || [];
    const adminBusyTimes = adminFreeBusy.calendars['primary']?.busy || [];
    
    // Combine all busy times
    const allBusyTimes: BusyTime[] = [...userBusyTimes, ...adminBusyTimes];

    // Generate slots for each day in range
    const slots: CommonSlot[] = [];
    const start = new Date(dateInfo.startDate);
    const end = new Date(dateInfo.endDate);
    
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dateStr = formatDateYYYYMMDD(d);
      
      const daySlots = calculateAvailableSlots(
        dateStr,
        availabilityRules as Availability[],
        allBusyTimes,
        slotDuration,
        admin.timezone
      );

      // Filter by time of day preference
      const filteredSlots = daySlots.filter(slot => {
        if (dateInfo.preferredTimeOfDay === 'any') return true;
        
        const hour = slot.start.getHours();
        if (dateInfo.preferredTimeOfDay === 'morning') return hour >= 6 && hour < 12;
        if (dateInfo.preferredTimeOfDay === 'afternoon') return hour >= 12 && hour < 17;
        if (dateInfo.preferredTimeOfDay === 'evening') return hour >= 17 && hour < 22;
        return true;
      });

      // Map to CommonSlot format
      for (const slot of filteredSlots) {
        const formatted = new Intl.DateTimeFormat('en-US', {
          weekday: 'long',
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
          timeZone: admin.timezone,
        }).format(slot.start);

        const timeDisplay = new Intl.DateTimeFormat('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          timeZone: admin.timezone,
        }).format(slot.start) + ' - ' + new Intl.DateTimeFormat('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          timeZone: admin.timezone,
        }).format(slot.end);

        const dayName = new Intl.DateTimeFormat('en-US', {
          weekday: 'long',
          timeZone: admin.timezone,
        }).format(slot.start);

        slots.push({
          startTime: slot.startISO,
          endTime: slot.endISO,
          startTimestamp: slot.startTimestamp,
          endTimestamp: slot.endTimestamp,
          formatted,
          date: dateStr,
          dayName,
          timeDisplay,
        });

        if (slots.length >= 20) break; // Get plenty of slots for multiple "give me more" requests
      }

      if (slots.length >= 20) break; // Break outer loop too
    }

    // Filter out excluded slots
    const filteredSlots = slots.filter(slot => {
      return !slotsToExclude.some(excluded => 
        excluded.startTime === slot.startTime && excluded.endTime === slot.endTime
      );
    });

    console.log(`Total slots found: ${slots.length}, After exclusion: ${filteredSlots.length}`);

    if (filteredSlots.length === 0) {
      return NextResponse.json({
        slots: [],
        totalFound: 0,
        dateRange: {
          start: dateInfo.startDate,
          end: dateInfo.endDate,
          preferredTimeOfDay: dateInfo.preferredTimeOfDay,
        },
      });
    }

    // Select diverse slots (spread across different days/times)
    const diverseSlots = selectDiverseSlots(filteredSlots, 3);

    return NextResponse.json({
      slots: diverseSlots,
      totalFound: slots.length,
      dateRange: {
        start: dateInfo.startDate,
        end: dateInfo.endDate,
        preferredTimeOfDay: dateInfo.preferredTimeOfDay,
      },
    });
  } catch (error) {
    console.error('Find slots error:', error);
    return NextResponse.json(
      { error: 'Failed to find available times', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

