-- Initial schema for Calendly Clone
-- Migration: 0001
-- Created: 2025-09-30

-- Single admin for the deployment
CREATE TABLE admin (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  google_id TEXT UNIQUE NOT NULL,
  email TEXT NOT NULL,
  name TEXT,
  refresh_token TEXT NOT NULL,      -- encrypted
  access_token TEXT NOT NULL,       -- encrypted  
  token_expires_at INTEGER NOT NULL, -- unix timestamp
  scope TEXT NOT NULL,               -- OAuth scopes granted
  timezone TEXT NOT NULL,            -- IANA timezone (e.g., "America/New_York")
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
);

-- Weekly availability configuration
CREATE TABLE availability (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  day_of_week INTEGER NOT NULL,     -- 0=Sunday, 1=Monday, ..., 6=Saturday
  start_time TEXT NOT NULL,         -- HH:MM format (24hr), e.g., "09:00"
  end_time TEXT NOT NULL,           -- HH:MM format (24hr), e.g., "17:00"
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  FOREIGN KEY (admin_id) REFERENCES admin(id) ON DELETE CASCADE,
  CHECK (day_of_week >= 0 AND day_of_week <= 6),
  CHECK (start_time < end_time)
);

-- Booking slot duration options (15, 30, 60 minutes)
CREATE TABLE booking_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  slot_duration INTEGER NOT NULL,   -- in minutes: 15, 30, or 60
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  FOREIGN KEY (admin_id) REFERENCES admin(id) ON DELETE CASCADE,
  CHECK (slot_duration IN (15, 30, 60))
);

-- Index for faster availability queries
CREATE INDEX idx_availability_admin_day ON availability(admin_id, day_of_week);

-- Index for faster admin lookups
CREATE INDEX idx_admin_google_id ON admin(google_id);

