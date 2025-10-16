/**
 * Availability Calculation Logic
 * Calculates available booking slots based on:
 * - Admin's availability rules (weekly schedule)
 * - Existing calendar events (busy times)
 * - Booking constraints (min notice, max days ahead, slot duration)
 */

import type { Availability } from '@/types/availability';
import type { BusyTime } from './google-calendar';

/**
 * Represents a time slot available for booking
 */
export interface TimeSlot {
  start: Date; // JavaScript Date object
  end: Date;
  startISO: string; // ISO 8601 string
  endISO: string;
  startTimestamp: number; // Unix timestamp in seconds
  endTimestamp: number;
}

/**
 * Calculate available time slots for a specific date
 * 
 * @param date - The date to calculate slots for (YYYY-MM-DD)
 * @param availabilityRules - Admin's weekly availability configuration
 * @param busyTimes - Busy periods from Google Calendar
 * @param slotDurationMinutes - Duration of each booking slot (15, 30, or 60)
 * @param adminTimezone - Admin's timezone (IANA format, e.g., "America/New_York")
 * @returns Array of available time slots
 */
export function calculateAvailableSlots(
  date: string, // YYYY-MM-DD format
  availabilityRules: Availability[],
  busyTimes: BusyTime[],
  slotDurationMinutes: number,
  adminTimezone: string
): TimeSlot[] {
  // Parse the date and get day of week
  const dateObj = new Date(date + 'T00:00:00'); // Parse as local date
  const dayOfWeek = dateObj.getDay(); // 0 = Sunday, 1 = Monday, etc.

  // Get availability rules for this day of week
  const rulesForDay = availabilityRules.filter(
    (rule) => rule.day_of_week === dayOfWeek
  );

  if (rulesForDay.length === 0) {
    // No availability on this day
    return [];
  }

  // Generate all potential slots based on availability rules
  const potentialSlots: TimeSlot[] = [];

  for (const rule of rulesForDay) {
    // Parse start and end times (HH:MM format)
    const [startHour, startMinute] = rule.start_time.split(':').map(Number);
    const [endHour, endMinute] = rule.end_time.split(':').map(Number);

    // Create Date objects for this day
    const ruleStart = new Date(dateObj);
    ruleStart.setHours(startHour, startMinute, 0, 0);

    const ruleEnd = new Date(dateObj);
    ruleEnd.setHours(endHour, endMinute, 0, 0);

    // Generate slots within this availability window
    let slotStart = new Date(ruleStart);

    while (slotStart < ruleEnd) {
      const slotEnd = new Date(slotStart.getTime() + slotDurationMinutes * 60 * 1000);

      // Only add if the full slot fits within the availability window
      if (slotEnd <= ruleEnd) {
        potentialSlots.push({
          start: new Date(slotStart),
          end: new Date(slotEnd),
          startISO: slotStart.toISOString(),
          endISO: slotEnd.toISOString(),
          startTimestamp: Math.floor(slotStart.getTime() / 1000),
          endTimestamp: Math.floor(slotEnd.getTime() / 1000),
        });
      }

      // Move to next slot
      slotStart = new Date(slotStart.getTime() + slotDurationMinutes * 60 * 1000);
    }
  }

  // Filter out slots that conflict with busy times
  const availableSlots = potentialSlots.filter((slot) => {
    return !busyTimes.some((busyTime) => {
      const busyStart = new Date(busyTime.start);
      const busyEnd = new Date(busyTime.end);
      
      // Check if slot overlaps with busy time
      return slot.start < busyEnd && busyStart < slot.end;
    });
  });

  return availableSlots;
}

/**
 * Filter slots by minimum notice requirement
 * Removes slots that are too soon (less than configured minimum notice)
 * 
 * @param slots - Array of time slots
 * @param minNoticeHours - Minimum hours of notice required (from booking config)
 * @returns Filtered array of slots
 */
export function filterByMinNotice(slots: TimeSlot[], minNoticeHours: number = 6): TimeSlot[] {
  const now = Date.now();
  const minNoticeMs = minNoticeHours * 60 * 60 * 1000;

  return slots.filter((slot) => {
    return slot.start.getTime() - now >= minNoticeMs;
  });
}

/**
 * Filter slots by maximum booking window
 * Removes slots that are too far in the future
 * 
 * @param slots - Array of time slots
 * @param maxDaysAhead - Maximum days ahead bookings are allowed (from booking config)
 * @returns Filtered array of slots
 */
export function filterByMaxDays(slots: TimeSlot[], maxDaysAhead: number = 21): TimeSlot[] {
  const now = Date.now();
  const maxMs = maxDaysAhead * 24 * 60 * 60 * 1000;

  return slots.filter((slot) => {
    return slot.start.getTime() - now <= maxMs;
  });
}

/**
 * Check if a specific date is within the allowed booking window
 * 
 * @param date - Date to check (YYYY-MM-DD)
 * @param maxDaysAhead - Maximum days ahead bookings are allowed (default 21)
 * @returns True if date is bookable
 */
export function isDateBookable(date: string, maxDaysAhead: number = 21): boolean {
  const dateObj = new Date(date + 'T00:00:00');
  const now = new Date();
  now.setHours(0, 0, 0, 0); // Start of today

  const daysFromNow = Math.floor((dateObj.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));

  return daysFromNow >= 0 && daysFromNow <= maxDaysAhead;
}

/**
 * Generate an array of bookable dates starting from today
 * 
 * @param maxDays - Maximum number of days ahead (default 21)
 * @returns Array of date strings (YYYY-MM-DD)
 */
export function getBookableDates(maxDays: number = 21): string[] {
  const dates: string[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i <= maxDays; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    dates.push(formatDateYYYYMMDD(date));
  }

  return dates;
}

/**
 * Format a Date object as YYYY-MM-DD
 * 
 * @param date - Date to format
 * @returns Formatted date string
 */
export function formatDateYYYYMMDD(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Format a time slot for display
 * 
 * @param slot - Time slot
 * @param timezone - Timezone for display
 * @param use24Hour - Use 24-hour format (default false)
 * @returns Formatted time string (e.g., "2:00 PM" or "14:00")
 */
export function formatTimeSlot(
  slot: TimeSlot,
  timezone?: string,
  use24Hour: boolean = false
): string {
  const options: Intl.DateTimeFormatOptions = {
    hour: 'numeric',
    minute: '2-digit',
    hour12: !use24Hour,
    timeZone: timezone,
  };

  const formatter = new Intl.DateTimeFormat('en-US', options);
  return formatter.format(slot.start);
}

/**
 * Get the day of week name for a date
 * 
 * @param date - Date string (YYYY-MM-DD)
 * @returns Day name (e.g., "Monday")
 */
export function getDayName(date: string): string {
  const dateObj = new Date(date + 'T00:00:00');
  return dateObj.toLocaleDateString('en-US', { weekday: 'long' });
}

/**
 * Validate that a time slot is still bookable
 * Checks minimum notice and maximum booking window
 * 
 * @param startTimestamp - Start time in Unix seconds
 * @param minNoticeHours - Minimum notice required (from booking config)
 * @param maxDaysAhead - Maximum days ahead allowed (from booking config)
 * @returns Object with isValid flag and error message if invalid
 */
export function validateSlotBookable(
  startTimestamp: number,
  minNoticeHours: number = 6,
  maxDaysAhead: number = 21
): {
  isValid: boolean;
  error?: string;
} {
  const now = Math.floor(Date.now() / 1000);
  const hoursUntilSlot = (startTimestamp - now) / 3600;

  // Check minimum notice
  if (hoursUntilSlot < minNoticeHours) {
    return {
      isValid: false,
      error: `Minimum ${minNoticeHours} hours notice required`,
    };
  }

  // Check maximum booking window
  const daysUntilSlot = hoursUntilSlot / 24;
  if (daysUntilSlot > maxDaysAhead) {
    return {
      isValid: false,
      error: `Bookings are only allowed up to ${maxDaysAhead} days in advance`,
    };
  }

  return { isValid: true };
}

