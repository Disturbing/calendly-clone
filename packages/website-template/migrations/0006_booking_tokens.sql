-- Booking tokens and reasons migration
-- Migration: 0006
-- Created: 2025-10-16

-- Add token columns for reschedule and cancel actions (nullable for existing bookings)
ALTER TABLE bookings ADD COLUMN reschedule_token TEXT;
ALTER TABLE bookings ADD COLUMN cancel_token TEXT;

-- Add reason columns for tracking why bookings were changed
ALTER TABLE bookings ADD COLUMN cancellation_reason TEXT;
ALTER TABLE bookings ADD COLUMN reschedule_reason TEXT;

-- Track if this booking was rescheduled from another
ALTER TABLE bookings ADD COLUMN rescheduled_from_id INTEGER REFERENCES bookings(id);

-- Create unique indexes for token lookups (handles uniqueness constraint)
CREATE UNIQUE INDEX idx_bookings_reschedule_token ON bookings(reschedule_token) WHERE reschedule_token IS NOT NULL;
CREATE UNIQUE INDEX idx_bookings_cancel_token ON bookings(cancel_token) WHERE cancel_token IS NOT NULL;

