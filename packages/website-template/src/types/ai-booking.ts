/**
 * Type definitions for AI booking assistant
 */

/**
 * User session data for temporary booking authentication
 */
export interface UserSession {
  email: string;
  accessToken: string; // encrypted
  expiresAt: number; // Unix timestamp in seconds
  createdAt: number; // Unix timestamp in seconds
}

/**
 * Time slot found by AI
 */
export interface CommonSlot {
  startTime: string; // ISO 8601 timestamp
  endTime: string; // ISO 8601 timestamp
  startTimestamp: number; // Unix timestamp in seconds
  endTimestamp: number; // Unix timestamp in seconds
  formatted: string; // Human-readable format like "Tuesday, Oct 17 at 6:00 PM"
  date: string; // YYYY-MM-DD
  dayName: string; // e.g., "Tuesday"
  timeDisplay: string; // e.g., "6:00 PM - 7:00 PM"
}

/**
 * AI booking flow states
 */
export type AIBookingState = 
  | 'welcome' // Initial screen with input
  | 'connecting' // Connecting to Google
  | 'searching' // AI is searching for slots
  | 'results' // Showing slot options
  | 'booking' // Booking in progress
  | 'confirmed' // Booking confirmed
  | 'error'; // Error state

/**
 * Response from findCommonSlots tool
 */
export interface FindSlotsResponse {
  slots: CommonSlot[];
  totalFound: number;
  searchCriteria: string;
}

/**
 * User preference for meeting time
 */
export interface MeetingPreference {
  text: string; // Raw user input
  startDate?: string; // Extracted start date
  endDate?: string; // Extracted end date
  preferredTimeOfDay?: 'morning' | 'afternoon' | 'evening' | 'any';
  preferredDays?: string[]; // e.g., ['monday', 'tuesday']
}

