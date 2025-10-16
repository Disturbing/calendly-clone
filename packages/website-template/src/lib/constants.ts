/**
 * Booking Configuration Constants
 * 
 * These will be refactored to database settings in a future phase.
 * For now, they are hardcoded for simplicity.
 */

export const BOOKING_CONFIG = {
  /**
   * Maximum number of days in advance a booking can be made
   * Current: 21 days (3 weeks)
   */
  MAX_DAYS_AHEAD: 21,

  /**
   * Minimum notice required before a booking (in hours)
   * Current: 6 hours
   */
  MIN_NOTICE_HOURS: 6,

  /**
   * Default slot duration in minutes (fallback if not in DB)
   * Current: 15 minutes
   */
  DEFAULT_SLOT_DURATION: 15,
} as const;

/**
 * System identifier for tracking events created by this app
 */
export const SYSTEM_IDENTIFIER = 'calendly-clone';

/**
 * Google Calendar API configuration
 */
export const GOOGLE_CALENDAR_CONFIG = {
  /**
   * Calendar ID to use (primary calendar)
   */
  CALENDAR_ID: 'primary',

  /**
   * Timezone for Google Calendar API requests
   * Will be overridden by admin's timezone from database
   */
  DEFAULT_TIMEZONE: 'UTC',
} as const;

