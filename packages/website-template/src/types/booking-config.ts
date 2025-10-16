/**
 * Booking Configuration Types
 * Dynamic settings that control booking behavior
 */

export interface BookingConfig {
  id: number;
  admin_id: number;
  max_days_ahead: number; // How far in advance bookings can be made
  min_notice_hours: number; // Minimum notice required before booking
  buffer_time: number; // Buffer time between meetings (in minutes)
  date_range_enabled: number; // Boolean: 0=false, 1=true
  created_at: number;
  updated_at: number;
}

export interface CreateBookingConfigData {
  admin_id: number;
  max_days_ahead?: number;
  min_notice_hours?: number;
  buffer_time?: number;
  date_range_enabled?: number;
}

export interface UpdateBookingConfigData {
  max_days_ahead?: number;
  min_notice_hours?: number;
  buffer_time?: number;
  date_range_enabled?: number;
}

