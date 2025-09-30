export interface Availability {
  id: number;
  admin_id: number;
  day_of_week: number; // 0=Sunday, 6=Saturday
  start_time: string; // HH:MM format
  end_time: string; // HH:MM format
  created_at: number;
}

export interface CreateAvailabilityData {
  admin_id: number;
  day_of_week: number;
  start_time: string;
  end_time: string;
}

export interface TimeRange {
  start_time: string; // HH:MM format
  end_time: string; // HH:MM format
}

export interface DayAvailability {
  day_of_week: number;
  ranges: TimeRange[];
}

export interface WeeklyAvailability {
  [key: number]: TimeRange[]; // day_of_week -> array of time ranges
}

export interface BookingSettings {
  id: number;
  admin_id: number;
  slot_duration: 15 | 30 | 60; // minutes
  created_at: number;
  updated_at: number;
}

export interface CreateBookingSettingsData {
  admin_id: number;
  slot_duration: 15 | 30 | 60;
}

// Day names for display
export const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export const DAY_NAMES_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

// Validation constants
export const MAX_RANGES_PER_DAY = 5;
export const TIME_INCREMENT_MINUTES = 15;
