-- Migration 0004: Add additional guests support
-- Adds a column to store additional guest emails for bookings

-- Add additional_guests column to bookings table
-- Stored as JSON array of email addresses
ALTER TABLE bookings ADD COLUMN additional_guests TEXT DEFAULT NULL;

-- Note: SQLite stores JSON as TEXT. We'll store it as a JSON array string like:
-- ["guest1@example.com", "guest2@example.com"]

