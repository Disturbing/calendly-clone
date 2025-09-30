-- Bookings table migration
-- Migration: 0002
-- Created: 2025-09-30

-- Bookings/appointments table
CREATE TABLE bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  guest_name TEXT NOT NULL,
  guest_email TEXT NOT NULL,
  start_time INTEGER NOT NULL,      -- unix timestamp (UTC)
  end_time INTEGER NOT NULL,        -- unix timestamp (UTC)
  timezone TEXT NOT NULL,           -- guest's IANA timezone
  google_event_id TEXT,             -- ID from Google Calendar API
  status TEXT NOT NULL DEFAULT 'confirmed', -- confirmed, cancelled
  notes TEXT,                       -- optional guest notes
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  FOREIGN KEY (admin_id) REFERENCES admin(id) ON DELETE CASCADE,
  CHECK (status IN ('confirmed', 'cancelled')),
  CHECK (start_time < end_time)
);

-- Indexes for faster queries
CREATE INDEX idx_bookings_admin ON bookings(admin_id);
CREATE INDEX idx_bookings_start_time ON bookings(start_time);
CREATE INDEX idx_bookings_guest_email ON bookings(guest_email);
CREATE INDEX idx_bookings_status ON bookings(status);
