/**
 * Booking entity from database
 */
export interface Booking {
  id: number;
  admin_id: number;
  guest_name: string;
  guest_email: string;
  start_time: number; // unix timestamp (UTC)
  end_time: number; // unix timestamp (UTC)
  timezone: string; // IANA timezone
  google_event_id: string | null;
  status: 'confirmed' | 'cancelled';
  notes: string | null;
  additional_guests: string | null; // JSON array of email addresses
  reschedule_token: string | null; // Secure token for reschedule link
  cancel_token: string | null; // Secure token for cancel link
  cancellation_reason: string | null; // Reason provided when cancelled
  reschedule_reason: string | null; // Reason provided when rescheduled
  rescheduled_from_id: number | null; // ID of original booking if rescheduled
  created_at: number;
  updated_at: number;
  // Sync status fields (added in migration 0005)
  sync_status?: 'synced' | 'deleted' | 'declined' | 'error';
  sync_message?: string | null; // Reason for deletion, decline message, or error
  attendee_status?: string | null; // JSON object of attendee responses
  last_synced_at?: number | null; // Unix timestamp of last sync
  event_deleted_at?: number | null; // Unix timestamp when deletion was detected
}

/**
 * Data required to create a booking in database
 */
export interface CreateBookingData {
  admin_id: number;
  guest_name: string;
  guest_email: string;
  start_time: number;
  end_time: number;
  timezone: string;
  notes?: string;
  additional_guests?: string; // JSON array of email addresses
}

/**
 * Form data collected from user during booking
 */
export interface BookingFormData {
  name: string;
  email: string;
  notes?: string;
}

/**
 * Available time slot with multiple time representations
 */
export interface TimeSlot {
  start: Date; // JavaScript Date object
  end: Date;
  startISO: string; // ISO 8601 format
  endISO: string;
  startTimestamp: number; // Unix timestamp in seconds
  endTimestamp: number;
  startTime?: string; // Formatted for display (e.g., "9:00 AM")
  endTime?: string;
}

/**
 * Available slots for a specific date
 */
export interface AvailableSlot {
  date: string; // YYYY-MM-DD
  slots: TimeSlot[];
}

/**
 * API request body for creating a booking
 */
export interface CreateBookingRequest {
  guestName: string;
  guestEmail: string;
  startTime: number; // Unix timestamp in seconds
  endTime: number;
  timezone: string; // IANA timezone (e.g., "America/New_York")
  notes?: string;
  additionalGuests?: string[]; // Additional guest email addresses
}

/**
 * API response for successful booking creation
 */
export interface CreateBookingResponse {
  success: true;
  booking: Booking;
  googleEventId: string;
  message: string;
}

/**
 * API response for available slots query
 */
export interface AvailableSlotsResponse {
  date: string;
  slots: Array<{
    startTime: number; // Unix timestamp
    endTime: number;
    startTimeFormatted: string; // e.g., "2:00 PM"
    endTimeFormatted: string;
    startISO: string;
    endISO: string;
  }>;
  timezone: string; // Admin's timezone
}

/**
 * Error response from API
 */
export interface BookingErrorResponse {
  error: string;
  details?: string;
}

/**
 * API request body for rescheduling a booking
 */
export interface RescheduleBookingRequest {
  startTime: number; // Unix timestamp in seconds (new time)
  endTime: number;
  timezone: string; // IANA timezone
  reason: string; // Reason for rescheduling (min 10 characters)
}

/**
 * API request body for cancelling a booking
 */
export interface CancelBookingRequest {
  reason: string; // Reason for cancellation (min 10 characters)
}

/**
 * API response for token verification
 */
export interface BookingTokenVerification {
  valid: boolean;
  booking?: Booking;
  error?: string;
}

/**
 * API response for successful reschedule
 */
export interface RescheduleBookingResponse {
  success: true;
  booking: Booking;
  message: string;
}

/**
 * API response for successful cancellation
 */
export interface CancelBookingResponse {
  success: true;
  booking: Booking;
  message: string;
}
