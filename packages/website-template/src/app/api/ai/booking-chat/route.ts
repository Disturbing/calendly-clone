/**
 * AI Booking Chat API
 * 
 * Uses Anthropic Claude to find optimal meeting times between user and admin
 * Tools: getUserAvailability, getAdminAvailability, findCommonSlots, bookMeeting
 */

import { NextRequest, NextResponse } from 'next/server';
import { streamText, tool } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { z } from 'zod';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { createDB } from '@/lib/db';
import { ensureValidToken } from '@/lib/token-manager';
import { getUserSession } from '@/lib/user-session';
import { decrypt } from '@/lib/encryption';
import { getFreeBusy } from '@/lib/google-calendar';
import { calculateAvailableSlots, formatDateYYYYMMDD } from '@/lib/availability';
import { createBookingWithConflictResolution } from '@/lib/conflict-resolution';
import { generateBookingTokens } from '@/lib/booking-tokens';
import type { CommonSlot } from '@/types/ai-booking';
import type { BusyTime } from '@/lib/google-calendar';
import type { Availability } from '@/types/availability';

export const runtime = 'edge';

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
    const body = await request.json();
    const { messages } = body as { messages: unknown };
    const baseUrl = new URL(request.url).origin;

    // Decrypt user's access token
    const userAccessToken = await decrypt(userSession.accessToken);
    const adminAccessToken = await ensureValidToken(env.DB as D1Database);

    // Get availability, booking config, and settings
    const availabilityRules = await db.availability.getAvailabilityForAdmin(admin.id);
    const bookingConfig = await db.bookingConfig.getOrCreateConfig(admin.id);
    const bookingSettings = await db.bookingSettings.getSettingsForAdmin(admin.id);
    const slotDuration = bookingSettings?.slot_duration || 30;

    // Define AI tools
    const tools = {
      // Get user's busy times from their Google Calendar
      getUserAvailability: tool({
        description: 'Get the user\'s busy times from their Google Calendar within a date range',
        parameters: z.object({
          startDate: z.string().describe('Start date in YYYY-MM-DD format'),
          endDate: z.string().describe('End date in YYYY-MM-DD format'),
        }),
        execute: async ({ startDate, endDate }) => {
          try {
            const startISO = new Date(startDate + 'T00:00:00').toISOString();
            const endISO = new Date(endDate + 'T23:59:59').toISOString();
            
            const freeBusyData = await getFreeBusy(
              startISO,
              endISO,
              userAccessToken,
              'primary'
            );

            const busyTimes = freeBusyData.calendars['primary']?.busy || [];
            
            return {
              success: true,
              busyTimes,
              totalBusyPeriods: busyTimes.length,
            };
          } catch (error) {
            console.error('Error getting user availability:', error);
            return {
              success: false,
              error: 'Failed to fetch your calendar availability',
            };
          }
        },
      }),

      // Get admin's busy times and availability rules
      getAdminAvailability: tool({
        description: 'Get the admin\'s busy times and working hours availability',
        parameters: z.object({
          startDate: z.string().describe('Start date in YYYY-MM-DD format'),
          endDate: z.string().describe('End date in YYYY-MM-DD format'),
        }),
        execute: async ({ startDate, endDate }) => {
          try {
            const startISO = new Date(startDate + 'T00:00:00').toISOString();
            const endISO = new Date(endDate + 'T23:59:59').toISOString();
            
            const freeBusyData = await getFreeBusy(
              startISO,
              endISO,
              adminAccessToken,
              'primary'
            );

            const busyTimes = freeBusyData.calendars['primary']?.busy || [];
            
            return {
              success: true,
              busyTimes,
              availabilityRules: availabilityRules,
              adminName: admin.name,
              timezone: admin.timezone,
            };
          } catch (error) {
            console.error('Error getting admin availability:', error);
            return {
              success: false,
              error: 'Failed to fetch admin availability',
            };
          }
        },
      }),

      // Find common available slots between user and admin
      findCommonSlots: tool({
        description: 'Find available meeting times that work for both user and admin',
        parameters: z.object({
          startDate: z.string().describe('Start date in YYYY-MM-DD format'),
          endDate: z.string().describe('End date in YYYY-MM-DD format'),
          preferredTimeOfDay: z.enum(['morning', 'afternoon', 'evening', 'any']).optional().describe('Preferred time of day'),
          maxResults: z.number().optional().default(3).describe('Maximum number of slots to return'),
        }),
        execute: async ({ startDate, endDate, preferredTimeOfDay = 'any', maxResults = 3 }) => {
          try {
            // Get both calendars' busy times
            const startISO = new Date(startDate + 'T00:00:00').toISOString();
            const endISO = new Date(endDate + 'T23:59:59').toISOString();
            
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
            const start = new Date(startDate);
            const end = new Date(endDate);
            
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
                if (preferredTimeOfDay === 'any') return true;
                
                const hour = slot.start.getHours();
                if (preferredTimeOfDay === 'morning') return hour >= 6 && hour < 12;
                if (preferredTimeOfDay === 'afternoon') return hour >= 12 && hour < 17;
                if (preferredTimeOfDay === 'evening') return hour >= 17 && hour < 22;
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

                if (slots.length >= maxResults * 3) break; // Get extra slots for filtering
              }

              if (slots.length >= maxResults * 3) break;
            }

            // Return top results
            const topSlots = slots.slice(0, maxResults);

            return {
              success: true,
              slots: topSlots,
              totalFound: slots.length,
            };
          } catch (error) {
            console.error('Error finding common slots:', error);
            return {
              success: false,
              error: 'Failed to find available times',
              slots: [],
            };
          }
        },
      }),

      // Book a meeting at the selected time
      bookMeeting: tool({
        description: 'Book a meeting at the selected time slot. Call this only when user confirms a specific time.',
        parameters: z.object({
          startTime: z.string().describe('Start time in ISO 8601 format'),
          endTime: z.string().describe('End time in ISO 8601 format'),
          guestName: z.string().describe('Guest\'s full name'),
          guestEmail: z.string().describe('Guest\'s email address'),
          notes: z.string().optional().describe('Optional notes for the meeting'),
        }),
        execute: async ({ startTime, endTime, guestName, guestEmail, notes }) => {
          try {
            const startTimestamp = Math.floor(new Date(startTime).getTime() / 1000);
            const endTimestamp = Math.floor(new Date(endTime).getTime() / 1000);

            // Generate tokens for booking management
            const tokens = generateBookingTokens();

            // Create calendar event with conflict resolution
            const result = await createBookingWithConflictResolution(
              {
                summary: `Meeting with ${guestName}`,
                description: notes,
                start: startTime,
                end: endTime,
                attendees: [
                  { email: guestEmail, displayName: guestName }
                ],
                timezone: admin.timezone,
              },
              adminAccessToken,
              baseUrl,
              tokens
            );

            // Store in database
            const booking = await db.bookings.createBooking({
              admin_id: admin.id,
              guest_name: guestName,
              guest_email: guestEmail,
              start_time: startTimestamp,
              end_time: endTimestamp,
              timezone: userSession.email, // Store user's timezone as their email for reference
              notes,
            });

            await db.bookings.updateBookingWithGoogleEventId(booking.id, result.event.id);
            await db.bookings.updateBookingWithTokens(booking.id, tokens.rescheduleToken, tokens.cancelToken);

            return {
              success: true,
              bookingId: booking.id,
              googleEventId: result.event.id,
              message: 'Meeting booked successfully! Calendar invite sent.',
            };
          } catch (error) {
            console.error('Error booking meeting:', error);
            return {
              success: false,
              error: 'Failed to book the meeting. Please try another time.',
            };
          }
        },
      }),
    };

    // Stream AI response with tools
    const result = streamText({
      model: anthropic('claude-3-5-haiku-20241022'),
      messages,
      tools,
      system: `You are a smart scheduling assistant helping ${userSession.email} book a meeting with ${admin.name}.

Your role:
1. Understand the user's scheduling preferences from their natural language input
2. Use tools to check both calendars and find mutual availability
3. Present exactly 3 available time slots in a structured format
4. When user confirms a time, use the bookMeeting tool

Important guidelines:
- Always call findCommonSlots to get available times based on user preferences
- Present times clearly with day, date, and time
- Only book when user explicitly confirms a specific time
- Be friendly and conversational but concise
- If no slots found, suggest expanding the date range or changing preferences

When presenting slots, respond ONLY with this exact JSON structure:
{
  "slots": [
    {"startTime": "ISO string", "endTime": "ISO string", "formatted": "Monday, Jan 15 at 2:00 PM"},
    {"startTime": "ISO string", "endTime": "ISO string", "formatted": "Tuesday, Jan 16 at 3:00 PM"},
    {"startTime": "ISO string", "endTime": "ISO string", "formatted": "Wednesday, Jan 17 at 4:00 PM"}
  ]
}

Current context:
- User: ${userSession.email}
- Meeting with: ${admin.name}
- Admin timezone: ${admin.timezone}`,
    });

    return result.toTextStreamResponse();
  } catch (error) {
    console.error('AI booking chat error:', error);
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500 }
    );
  }
}

