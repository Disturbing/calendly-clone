/**
 * Conflict Resolution for Calendar Bookings
 * Implements optimistic locking with intelligent conflict resolution
 * 
 * Strategy:
 * 1. Create event with system identifier
 * 2. Query for overlapping events immediately
 * 3. If conflicts exist:
 *    - Manual events (not from our system) → Delete ours, fail gracefully
 *    - System events → Use creation timestamp as tiebreaker
 * 4. Delete losing events, keep the winner
 */

import {
  createCalendarEvent,
  getCalendarEvents,
  deleteCalendarEvent,
  eventsOverlap,
  isSystemEvent,
  type GoogleCalendarEvent,
} from './google-calendar';

/**
 * Error thrown when a booking conflict is detected
 */
export class ConflictError extends Error {
  constructor(message: string, public cause?: unknown) {
    super(message);
    this.name = 'ConflictError';
  }
}

/**
 * Result of a successful booking with conflict resolution
 */
export interface BookingResult {
  success: true;
  event: GoogleCalendarEvent;
  conflictsResolved?: number; // Number of conflicting events removed
}

/**
 * Data required to create a booking
 */
export interface BookingData {
  summary: string;
  description?: string;
  start: string; // ISO 8601 timestamp
  end: string;
  attendees?: Array<{ email: string; displayName?: string }>;
  bookingId?: string;
  timezone?: string;
}

/**
 * Create a booking with automatic conflict resolution
 * 
 * Process:
 * 1. Create the event in Google Calendar
 * 2. Immediately fetch all events in the same time slot
 * 3. Check for overlapping events
 * 4. Resolve conflicts intelligently:
 *    - Manual events always win (our event gets deleted)
 *    - Among system events, oldest creation time wins
 * 
 * @param bookingData - Booking details
 * @param accessToken - Valid Google access token
 * @param baseUrl - Base URL for reschedule/cancel links (optional)
 * @param tokens - Reschedule and cancel tokens (optional)
 * @returns Booking result if successful
 * @throws ConflictError if booking conflicts with a higher-priority event
 */
export async function createBookingWithConflictResolution(
  bookingData: BookingData,
  accessToken: string,
  baseUrl?: string,
  tokens?: { rescheduleToken: string; cancelToken: string }
): Promise<BookingResult> {
  // Step 1: Create the event with our system identifier
  console.log('Creating calendar event...');
  const ourEvent = await createCalendarEvent(bookingData, accessToken, undefined, baseUrl, tokens);

  // Step 2: Immediately query for all events in this time range
  console.log('Checking for conflicts...');
  const allEvents = await getCalendarEvents(
    bookingData.start,
    bookingData.end,
    accessToken
  );

  // Step 3: Find overlapping events (excluding our newly created event)
  const overlappingEvents = allEvents.filter(
    (event) => event.id !== ourEvent.id && eventsOverlap(event, ourEvent)
  );

  if (overlappingEvents.length === 0) {
    // No conflicts! Success
    console.log('No conflicts detected. Booking successful.');
    return {
      success: true,
      event: ourEvent,
    };
  }

  console.log(`Found ${overlappingEvents.length} overlapping event(s). Resolving conflicts...`);

  // Step 4: Classify conflicts - manual vs system events
  const manualEvents = overlappingEvents.filter((event) => !isSystemEvent(event));
  const systemEvents = overlappingEvents.filter((event) => isSystemEvent(event));

  // Step 5: Manual events take priority - delete ours and fail
  if (manualEvents.length > 0) {
    console.log('Manual event(s) detected. Deleting our event and failing gracefully.');
    await deleteCalendarEvent(ourEvent.id, accessToken);
    
    throw new ConflictError(
      'This time slot is no longer available. A calendar event was manually added during booking.'
    );
  }

  // Step 6: All conflicts are system events - use timestamp tiebreaker
  const allSystemEvents = [...systemEvents, ourEvent];
  
  // Sort by creation timestamp (oldest first)
  allSystemEvents.sort((a, b) => {
    const timeA = new Date(a.created).getTime();
    const timeB = new Date(b.created).getTime();
    return timeA - timeB;
  });

  const winner = allSystemEvents[0];

  // Step 7: Check if we won or lost
  if (winner.id === ourEvent.id) {
    // We won! Delete all other system events
    console.log('Our event won the tiebreaker. Cleaning up conflicting events.');
    
    for (const event of systemEvents) {
      try {
        await deleteCalendarEvent(event.id, accessToken);
      } catch (error) {
        console.error(`Failed to delete conflicting event ${event.id}:`, error);
        // Continue cleaning up other events
      }
    }

    return {
      success: true,
      event: ourEvent,
      conflictsResolved: systemEvents.length,
    };
  } else {
    // We lost - delete our event and fail
    console.log('Another event won the tiebreaker. Deleting our event.');
    await deleteCalendarEvent(ourEvent.id, accessToken);
    
    throw new ConflictError(
      'This time slot was just booked by someone else. Please select another time.'
    );
  }
}

/**
 * Verify a time slot is available before attempting to book
 * This is a pre-check that can save API calls, but doesn't eliminate race conditions
 * 
 * @param startTime - Slot start time (ISO 8601)
 * @param endTime - Slot end time (ISO 8601)
 * @param accessToken - Valid Google access token
 * @returns True if slot appears available
 */
export async function verifySlotAvailable(
  startTime: string,
  endTime: string,
  accessToken: string
): Promise<boolean> {
  const events = await getCalendarEvents(startTime, endTime, accessToken);
  
  const overlapping = events.filter((event) =>
    eventsOverlap({ start: startTime, end: endTime }, event)
  );

  return overlapping.length === 0;
}

