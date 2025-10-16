-- Migration 0005: Add booking sync status and event details
-- Tracks synchronization with Google Calendar and attendee responses

-- Add columns to track sync status
ALTER TABLE bookings ADD COLUMN sync_status TEXT DEFAULT 'synced'; 
-- Values: 'synced', 'deleted', 'declined', 'error'

ALTER TABLE bookings ADD COLUMN sync_message TEXT DEFAULT NULL;
-- Stores reason for deletion, decline message, or error details

ALTER TABLE bookings ADD COLUMN attendee_status TEXT DEFAULT NULL;
-- JSON object storing attendee response statuses and comments
-- Format: {"guest@email.com": {"status": "accepted", "comment": null}}

ALTER TABLE bookings ADD COLUMN last_synced_at INTEGER DEFAULT NULL;
-- Unix timestamp of last successful sync with Google Calendar

ALTER TABLE bookings ADD COLUMN event_deleted_at INTEGER DEFAULT NULL;
-- Unix timestamp when we detected the event was deleted

-- Create index for efficient sync queries
CREATE INDEX idx_bookings_sync_status ON bookings(sync_status);
CREATE INDEX idx_bookings_last_synced ON bookings(last_synced_at);

