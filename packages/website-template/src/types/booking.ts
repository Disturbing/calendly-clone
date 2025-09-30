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
  created_at: number;
  updated_at: number;
}

export interface CreateBookingData {
  admin_id: number;
  guest_name: string;
  guest_email: string;
  start_time: number;
  end_time: number;
  timezone: string;
  notes?: string;
}

export interface BookingFormData {
  name: string;
  email: string;
  notes?: string;
}

export interface TimeSlot {
  start: Date;
  end: Date;
  startTime: string; // formatted time like "9:00 AM"
  endTime: string; // formatted time like "9:30 AM"
}

export interface AvailableSlot {
  date: string; // YYYY-MM-DD
  slots: TimeSlot[];
}
