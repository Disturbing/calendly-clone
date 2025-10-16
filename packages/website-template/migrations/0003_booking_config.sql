-- Migration 0003: Add booking configuration table for dynamic settings
-- Replaces hardcoded constants with database-driven configuration

-- Booking configuration table
-- Stores customizable booking rules and constraints
CREATE TABLE booking_config (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL UNIQUE,
  
  -- Booking window constraints
  max_days_ahead INTEGER NOT NULL DEFAULT 21,  -- How far in advance bookings can be made
  min_notice_hours INTEGER NOT NULL DEFAULT 6, -- Minimum notice required before booking
  
  -- Optional: Buffer time between meetings (in minutes)
  buffer_time INTEGER NOT NULL DEFAULT 0,
  
  -- Date range limits
  date_range_enabled INTEGER NOT NULL DEFAULT 1, -- Boolean: 0=false, 1=true
  
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  
  FOREIGN KEY (admin_id) REFERENCES admin(id) ON DELETE CASCADE,
  CHECK (max_days_ahead > 0),
  CHECK (min_notice_hours >= 0),
  CHECK (buffer_time >= 0),
  CHECK (date_range_enabled IN (0, 1))
);

-- Create index for faster queries
CREATE INDEX idx_booking_config_admin ON booking_config(admin_id);

-- Insert default configuration for existing admin (if any)
INSERT OR IGNORE INTO booking_config (admin_id, max_days_ahead, min_notice_hours, buffer_time)
SELECT id, 21, 6, 0 
FROM admin 
LIMIT 1;

