/**
 * Google Calendar Sync Utilities
 * Handles synchronization between bookings and Google Calendar events
 * Detects deletions, attendee responses, and status changes
 */

import { getCalendarEvent, GoogleCalendarError, type GoogleCalendarEvent } from './google-calendar';
import type { Booking } from '@/types/booking';

export type SyncStatus = 'synced' | 'deleted' | 'declined' | 'error';

export interface AttendeeResponse {
  status: 'needsAction' | 'accepted' | 'declined' | 'tentative';
  comment?: string;
}

export interface AttendeeStatusMap {
  [email: string]: AttendeeResponse;
}

export interface SyncResult {
  success: boolean;
  status: SyncStatus;
  message: string | null;
  attendeeStatus: AttendeeStatusMap | null;
  eventDeleted: boolean;
  lastSyncedAt: number;
}

/**
 * Sync a booking with its Google Calendar event
 * Checks if event exists, gets attendee responses, detects changes
 * 
 * @param booking - Booking to sync
 * @param accessToken - Valid Google Calendar access token
 * @returns Sync result with status and attendee information
 */
export async function syncBookingWithCalendar(
  booking: Booking,
  accessToken: string
): Promise<SyncResult> {
  const now = Math.floor(Date.now() / 1000);

  // If no Google event ID, cannot sync
  if (!booking.google_event_id) {
    return {
      success: false,
      status: 'error',
      message: 'No Google Calendar event ID associated with this booking',
      attendeeStatus: null,
      eventDeleted: false,
      lastSyncedAt: now,
    };
  }

  try {
    // Try to fetch the event from Google Calendar
    const event = await getCalendarEvent(accessToken, booking.google_event_id);

    // Check if event is cancelled (deleted)
    if (event.status === 'cancelled') {
      return {
        success: true,
        status: 'deleted',
        message: 'Event was cancelled/deleted from Google Calendar',
        attendeeStatus: null,
        eventDeleted: true,
        lastSyncedAt: now,
      };
    }

    // Event exists! Check attendee responses
    const attendeeStatus = extractAttendeeStatus(event);
    
    // Check if any primary guests declined
    const primaryGuestDeclined = checkPrimaryGuestDeclined(
      booking.guest_email,
      booking.additional_guests,
      attendeeStatus
    );

    if (primaryGuestDeclined.declined) {
      return {
        success: true,
        status: 'declined',
        message: primaryGuestDeclined.message,
        attendeeStatus,
        eventDeleted: false,
        lastSyncedAt: now,
      };
    }

    // Event exists and is active
    return {
      success: true,
      status: 'synced',
      message: null,
      attendeeStatus,
      eventDeleted: false,
      lastSyncedAt: now,
    };
  } catch (error) {
    // Check if event was deleted
    if (error instanceof GoogleCalendarError) {
      // Google Calendar API returns 404 for not found, 410 for deleted
      if (error.statusCode === 404 || error.statusCode === 410) {
        return {
          success: true,
          status: 'deleted',
          message: 'Event was deleted from Google Calendar',
          attendeeStatus: null,
          eventDeleted: true,
          lastSyncedAt: now,
        };
      }

      // Some other Google Calendar error occurred
      return {
        success: false,
        status: 'error',
        message: `Sync error: ${error.message}`,
        attendeeStatus: null,
        eventDeleted: false,
        lastSyncedAt: now,
      };
    }
    
    // Generic error
    if (error instanceof Error) {
      return {
        success: false,
        status: 'error',
        message: `Sync error: ${error.message}`,
        attendeeStatus: null,
        eventDeleted: false,
        lastSyncedAt: now,
      };
    }

    return {
      success: false,
      status: 'error',
      message: 'Unknown sync error',
      attendeeStatus: null,
      eventDeleted: false,
      lastSyncedAt: now,
    };
  }
}

/**
 * Extract attendee response status from a Google Calendar event
 * 
 * @param event - Google Calendar event
 * @returns Map of email addresses to attendee responses
 */
function extractAttendeeStatus(event: GoogleCalendarEvent): AttendeeStatusMap {
  const statusMap: AttendeeStatusMap = {};

  if (!event.attendees || event.attendees.length === 0) {
    return statusMap;
  }

  for (const attendee of event.attendees) {
    statusMap[attendee.email.toLowerCase()] = {
      status: attendee.responseStatus || 'needsAction',
      comment: attendee.comment,
    };
  }

  return statusMap;
}

/**
 * Check if any primary guest (main guest or additional guests) declined
 * 
 * @param guestEmail - Main guest email
 * @param additionalGuests - JSON string of additional guest emails
 * @param attendeeStatus - Map of attendee responses
 * @returns Object indicating if declined and the decline message
 */
function checkPrimaryGuestDeclined(
  guestEmail: string,
  additionalGuests: string | null,
  attendeeStatus: AttendeeStatusMap
): { declined: boolean; message: string | null } {
  // Check main guest
  const mainGuestStatus = attendeeStatus[guestEmail.toLowerCase()];
  if (mainGuestStatus?.status === 'declined') {
    const message = mainGuestStatus.comment
      ? `${guestEmail} declined: ${mainGuestStatus.comment}`
      : `${guestEmail} declined the invitation`;
    return { declined: true, message };
  }

  // Check additional guests
  if (additionalGuests) {
    try {
      const guests = JSON.parse(additionalGuests) as string[];
      for (const email of guests) {
        const status = attendeeStatus[email.toLowerCase()];
        if (status?.status === 'declined') {
          const message = status.comment
            ? `${email} declined: ${status.comment}`
            : `${email} declined the invitation`;
          return { declined: true, message };
        }
      }
    } catch (error) {
      console.error('Failed to parse additional guests:', error);
    }
  }

  return { declined: false, message: null };
}

/**
 * Format attendee status for display
 * 
 * @param attendeeStatus - JSON string from database
 * @returns Parsed attendee status map
 */
export function parseAttendeeStatus(attendeeStatus: string | null): AttendeeStatusMap | null {
  if (!attendeeStatus) return null;
  
  try {
    return JSON.parse(attendeeStatus) as AttendeeStatusMap;
  } catch (error) {
    console.error('Failed to parse attendee status:', error);
    return null;
  }
}

/**
 * Get a human-readable status message
 * 
 * @param booking - Booking with sync status
 * @returns Formatted status message
 */
export function getSyncStatusMessage(booking: Booking): {
  status: string;
  message: string;
  variant: 'default' | 'warning' | 'error' | 'success';
} {
  switch (booking.sync_status) {
    case 'synced':
      return {
        status: 'Synced',
        message: 'Event is active in Google Calendar',
        variant: 'success',
      };
    case 'deleted':
      return {
        status: 'Deleted',
        message: booking.sync_message || 'Event was deleted from Google Calendar',
        variant: 'error',
      };
    case 'declined':
      return {
        status: 'Declined',
        message: booking.sync_message || 'Guest declined the invitation',
        variant: 'warning',
      };
    case 'error':
      return {
        status: 'Sync Error',
        message: booking.sync_message || 'Unable to sync with Google Calendar',
        variant: 'error',
      };
    default:
      return {
        status: 'Unknown',
        message: 'Unknown sync status',
        variant: 'default',
      };
  }
}

