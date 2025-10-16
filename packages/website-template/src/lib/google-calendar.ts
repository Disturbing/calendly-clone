/**
 * Google Calendar API Integration
 * Handles FreeBusy queries, event creation, deletion, and conflict detection
 */

import { GOOGLE_CALENDAR_CONFIG, SYSTEM_IDENTIFIER } from './constants';

const CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3';

/**
 * Google Calendar Event interface
 */
export interface GoogleCalendarEvent {
  id: string;
  status?: 'confirmed' | 'tentative' | 'cancelled'; // Event status from Google
  summary: string;
  description?: string;
  start: {
    dateTime: string;
    timeZone?: string;
  };
  end: {
    dateTime: string;
    timeZone?: string;
  };
  attendees?: Array<{
    email: string;
    displayName?: string;
    responseStatus?: 'needsAction' | 'accepted' | 'declined' | 'tentative';
    comment?: string;
  }>;
  created: string; // ISO 8601 timestamp
  updated: string;
  extendedProperties?: {
    private?: {
      [key: string]: string;
    };
    shared?: {
      [key: string]: string;
    };
  };
}

/**
 * FreeBusy time period
 */
export interface BusyTime {
  start: string; // ISO 8601 timestamp
  end: string;
}

/**
 * FreeBusy API response
 */
export interface FreeBusyResponse {
  timeMin: string;
  timeMax: string;
  calendars: {
    [calendarId: string]: {
      busy: BusyTime[];
      errors?: Array<{
        domain: string;
        reason: string;
      }>;
    };
  };
}

/**
 * Error class for Google Calendar API errors
 */
export class GoogleCalendarError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public cause?: unknown
  ) {
    super(message);
    this.name = 'GoogleCalendarError';
  }
}

/**
 * Query FreeBusy information for a calendar
 * Returns busy time periods within the specified range
 * 
 * @param startTime - Start of time range (ISO 8601)
 * @param endTime - End of time range (ISO 8601)
 * @param accessToken - Valid Google access token
 * @param calendarId - Calendar ID (default: 'primary')
 * @returns FreeBusy response with busy time periods
 */
export async function getFreeBusy(
  startTime: string,
  endTime: string,
  accessToken: string,
  calendarId: string = GOOGLE_CALENDAR_CONFIG.CALENDAR_ID
): Promise<FreeBusyResponse> {
  const url = `${CALENDAR_API_BASE}/freeBusy`;

  const body = {
    timeMin: startTime,
    timeMax: endTime,
    items: [{ id: calendarId }],
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('FreeBusy API error:', errorText);
      throw new GoogleCalendarError(
        'Failed to fetch calendar availability',
        response.status
      );
    }

    const data = await response.json();
    return data as FreeBusyResponse;
  } catch (error) {
    if (error instanceof GoogleCalendarError) {
      throw error;
    }
    console.error('FreeBusy query failed:', error);
    throw new GoogleCalendarError('Network error querying calendar availability', undefined, error);
  }
}

/**
 * Create a calendar event with attendees
 * Includes system identifier in extended properties for conflict resolution
 * 
 * @param eventData - Event details
 * @param accessToken - Valid Google access token
 * @param calendarId - Calendar ID (default: 'primary')
 * @param baseUrl - Base URL for reschedule/cancel links (optional)
 * @param tokens - Reschedule and cancel tokens (optional)
 * @returns Created event with Google-assigned ID
 */
export async function createCalendarEvent(
  eventData: {
    summary: string;
    description?: string;
    start: string; // ISO 8601 timestamp
    end: string;
    attendees?: Array<{ email: string; displayName?: string }>;
    bookingId?: string; // Unique booking ID from our system
    timezone?: string;
  },
  accessToken: string,
  calendarId: string = GOOGLE_CALENDAR_CONFIG.CALENDAR_ID,
  baseUrl?: string,
  tokens?: { rescheduleToken: string; cancelToken: string }
): Promise<GoogleCalendarEvent> {
  const url = `${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events?sendUpdates=all`;

  // Build description with optional reschedule/cancel links
  let description = eventData.description || '';
  if (baseUrl && tokens) {
    const linksSection = `

---
Manage your booking:
• Reschedule: ${baseUrl}/reschedule/${tokens.rescheduleToken}
• Cancel: ${baseUrl}/cancel/${tokens.cancelToken}`;
    description = description + linksSection;
  }

  const body: Partial<GoogleCalendarEvent> = {
    summary: eventData.summary,
    description,
    start: {
      dateTime: eventData.start,
      timeZone: eventData.timezone || GOOGLE_CALENDAR_CONFIG.DEFAULT_TIMEZONE,
    },
    end: {
      dateTime: eventData.end,
      timeZone: eventData.timezone || GOOGLE_CALENDAR_CONFIG.DEFAULT_TIMEZONE,
    },
    attendees: eventData.attendees?.map(attendee => ({
      email: attendee.email,
      displayName: attendee.displayName,
    })),
    extendedProperties: {
      private: {
        createdBy: SYSTEM_IDENTIFIER,
        bookingId: eventData.bookingId || generateBookingId(),
        systemTimestamp: Date.now().toString(),
      },
    },
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Create event API error:', errorText);
      throw new GoogleCalendarError(
        'Failed to create calendar event',
        response.status
      );
    }

    const event = await response.json();
    return event as GoogleCalendarEvent;
  } catch (error) {
    if (error instanceof GoogleCalendarError) {
      throw error;
    }
    console.error('Event creation failed:', error);
    throw new GoogleCalendarError('Network error creating calendar event', undefined, error);
  }
}

/**
 * Update a calendar event
 * Used for rescheduling and cancellation with reasons
 * 
 * @param eventId - Google Calendar event ID
 * @param updates - Fields to update
 * @param accessToken - Valid Google access token
 * @param calendarId - Calendar ID (default: 'primary')
 * @returns Updated event
 */
export async function updateCalendarEvent(
  eventId: string,
  updates: {
    summary?: string;
    description?: string;
    start?: string; // ISO 8601 timestamp
    end?: string;
    timezone?: string;
  },
  accessToken: string,
  calendarId: string = GOOGLE_CALENDAR_CONFIG.CALENDAR_ID
): Promise<GoogleCalendarEvent> {
  const url = `${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}?sendUpdates=all`;

  // Build update body
  const body: Partial<GoogleCalendarEvent> = {};
  
  if (updates.summary !== undefined) {
    body.summary = updates.summary;
  }
  if (updates.description !== undefined) {
    body.description = updates.description;
  }
  if (updates.start) {
    body.start = {
      dateTime: updates.start,
      timeZone: updates.timezone || GOOGLE_CALENDAR_CONFIG.DEFAULT_TIMEZONE,
    };
  }
  if (updates.end) {
    body.end = {
      dateTime: updates.end,
      timeZone: updates.timezone || GOOGLE_CALENDAR_CONFIG.DEFAULT_TIMEZONE,
    };
  }

  try {
    const response = await fetch(url, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Update event API error:', errorText);
      throw new GoogleCalendarError(
        'Failed to update calendar event',
        response.status
      );
    }

    const event = await response.json();
    return event as GoogleCalendarEvent;
  } catch (error) {
    if (error instanceof GoogleCalendarError) {
      throw error;
    }
    console.error('Event update failed:', error);
    throw new GoogleCalendarError('Network error updating calendar event', undefined, error);
  }
}

/**
 * Get calendar events within a time range
 * Used for conflict detection after creating an event
 * 
 * @param startTime - Start of time range (ISO 8601)
 * @param endTime - End of time range (ISO 8601)
 * @param accessToken - Valid Google access token
 * @param calendarId - Calendar ID (default: 'primary')
 * @returns Array of events in the time range
 */
export async function getCalendarEvents(
  startTime: string,
  endTime: string,
  accessToken: string,
  calendarId: string = GOOGLE_CALENDAR_CONFIG.CALENDAR_ID
): Promise<GoogleCalendarEvent[]> {
  const url = new URL(`${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events`);
  url.searchParams.set('timeMin', startTime);
  url.searchParams.set('timeMax', endTime);
  url.searchParams.set('singleEvents', 'true'); // Expand recurring events
  url.searchParams.set('orderBy', 'startTime');

  try {
    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Get events API error:', errorText);
      throw new GoogleCalendarError(
        'Failed to fetch calendar events',
        response.status
      );
    }

    const data = (await response.json()) as { items?: GoogleCalendarEvent[] };
    return data.items || [];
  } catch (error) {
    if (error instanceof GoogleCalendarError) {
      throw error;
    }
    console.error('Failed to fetch events:', error);
    throw new GoogleCalendarError('Network error fetching calendar events', undefined, error);
  }
}

/**
 * Get a specific calendar event by ID
 * Used for syncing booking status with Google Calendar
 * 
 * @param accessToken - Valid Google access token
 * @param eventId - Google Calendar event ID
 * @param calendarId - Calendar ID (default: 'primary')
 * @returns The calendar event
 * @throws GoogleCalendarError if event not found or API error
 */
export async function getCalendarEvent(
  accessToken: string,
  eventId: string,
  calendarId: string = GOOGLE_CALENDAR_CONFIG.CALENDAR_ID
): Promise<GoogleCalendarEvent> {
  const url = `${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`;

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Get event API error:', response.status, errorText);
      
      // 404 = not found, 410 = deleted
      if (response.status === 404 || response.status === 410) {
        throw new GoogleCalendarError(
          'Event not found or deleted',
          response.status,
          errorText
        );
      }
      
      throw new GoogleCalendarError(
        'Failed to fetch calendar event',
        response.status,
        errorText
      );
    }

    const event = (await response.json()) as GoogleCalendarEvent;
    return event;
  } catch (error) {
    if (error instanceof GoogleCalendarError) {
      throw error;
    }
    console.error('Network error fetching calendar event:', error);
    throw new GoogleCalendarError('Network error fetching calendar event', undefined, error);
  }
}

/**
 * Delete a calendar event by ID
 * Used for conflict resolution when our event loses priority
 * 
 * @param eventId - Google Calendar event ID
 * @param accessToken - Valid Google access token
 * @param calendarId - Calendar ID (default: 'primary')
 */
export async function deleteCalendarEvent(
  eventId: string,
  accessToken: string,
  calendarId: string = GOOGLE_CALENDAR_CONFIG.CALENDAR_ID
): Promise<void> {
  const url = `${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}?sendUpdates=all`;

  try {
    const response = await fetch(url, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    // 204 No Content or 404 Not Found (already deleted) are both acceptable
    if (!response.ok && response.status !== 404) {
      const errorText = await response.text();
      console.error('Delete event API error:', errorText);
      throw new GoogleCalendarError(
        'Failed to delete calendar event',
        response.status
      );
    }
  } catch (error) {
    if (error instanceof GoogleCalendarError) {
      throw error;
    }
    console.error('Event deletion failed:', error);
    throw new GoogleCalendarError('Network error deleting calendar event', undefined, error);
  }
}

/**
 * Check if two events overlap in time
 * 
 * @param event1 - First event
 * @param event2 - Second event
 * @returns True if events overlap
 */
export function eventsOverlap(
  event1: { start: string; end: string } | GoogleCalendarEvent,
  event2: { start: string; end: string } | GoogleCalendarEvent
): boolean {
  // Extract datetime strings from events
  const start1 = typeof event1.start === 'string' ? event1.start : event1.start.dateTime;
  const end1 = typeof event1.end === 'string' ? event1.end : event1.end.dateTime;
  const start2 = typeof event2.start === 'string' ? event2.start : event2.start.dateTime;
  const end2 = typeof event2.end === 'string' ? event2.end : event2.end.dateTime;

  const start1Time = new Date(start1).getTime();
  const end1Time = new Date(end1).getTime();
  const start2Time = new Date(start2).getTime();
  const end2Time = new Date(end2).getTime();

  // Events overlap if one starts before the other ends
  return start1Time < end2Time && start2Time < end1Time;
}

/**
 * Check if an event was created by our system
 * 
 * @param event - Google Calendar event
 * @returns True if event has our system identifier
 */
export function isSystemEvent(event: GoogleCalendarEvent): boolean {
  return event.extendedProperties?.private?.createdBy === SYSTEM_IDENTIFIER;
}

/**
 * Generate a unique booking ID
 * Used to track bookings across our system and Google Calendar
 */
function generateBookingId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

