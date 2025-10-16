<!-- 0ee03a3c-663f-49ae-8e12-2a7e2bbb30a8 cc27e812-69a6-4583-b804-f419d7808807 -->
# Reschedule and Cancellation Feature

## Overview

Implement secure reschedule and cancel links in calendar invitations, allowing guests to modify bookings with reasons that appear in updated calendar events.

## Database Changes

### Migration: Add booking tokens table

**File**: `packages/website-template/migrations/0004_booking_tokens.sql`

Create new table to store secure tokens for reschedule/cancel actions:

```sql
CREATE TABLE booking_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL,
  token TEXT NOT NULL UNIQUE,
  action TEXT NOT NULL, -- 'reschedule' or 'cancel'
  expires_at INTEGER NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
);
```

### Update bookings table schema

Add fields to track rescheduling/cancellation reasons and history:

- `cancellation_reason` TEXT
- `reschedule_reason` TEXT  
- `rescheduled_from_id` INTEGER (references original booking if rescheduled)

## Backend API Routes

### 1. Token Generation Utility

**File**: `packages/website-template/src/lib/booking-tokens.ts`

Functions to:

- Generate secure random tokens (crypto-based)
- Create token records with expiration (30 days)
- Validate and consume tokens
- Include token in DB operations

### 2. GET `/api/bookings/verify-token`

**File**: `packages/website-template/src/app/api/bookings/verify-token/route.ts`

Verify token validity and return booking details:

- Query params: `token`, `action` (reschedule/cancel)
- Returns: Booking details if valid, error if expired/invalid
- Does NOT consume the token (read-only check)

### 3. GET `/api/bookings/reschedule/[token]/slots`

**File**: `packages/website-template/src/app/api/bookings/reschedule/[token]/slots/route.ts`

Get available slots for rescheduling (similar to availability/slots):

- Verify token
- Exclude current booking's time slot from conflicts
- Return available slots

### 4. POST `/api/bookings/reschedule/[token]`

**File**: `packages/website-template/src/app/api/bookings/reschedule/[token]/route.ts`

Process reschedule request:

- Verify token and consume it
- Validate new time slot
- Update Google Calendar event with new time + reason in description
- Update booking record with new times + reschedule_reason
- Mark token as used
- Return success

### 5. POST `/api/bookings/cancel/[token]`

**File**: `packages/website-template/src/app/api/bookings/cancel/[token]/route.ts`

Process cancellation:

- Verify token and consume it
- Update Google Calendar event description with cancellation reason
- Update booking status to 'cancelled' + cancellation_reason
- Mark token as used
- Return success

## Google Calendar Integration Updates

### Update `google-calendar.ts`

**File**: `packages/website-template/src/lib/google-calendar.ts`

Add new function `updateCalendarEvent`:

```typescript
export async function updateCalendarEvent(
  eventId: string,
  updates: {
    summary?: string;
    description?: string;
    start?: string;
    end?: string;
    timezone?: string;
  },
  accessToken: string,
  calendarId: string = GOOGLE_CALENDAR_CONFIG.CALENDAR_ID
): Promise<GoogleCalendarEvent>
```

Uses `PATCH` method with `sendUpdates=all` query parameter to notify attendees.

### Update `createCalendarEvent` in `google-calendar.ts`

Modify to include reschedule/cancel links in event description:

```
Meeting with [Guest Name]

Notes: [guest notes if any]

Manage your booking:
Reschedule: https://[domain]/reschedule/[token]
Cancel: https://[domain]/cancel/[token]
```

## Frontend Pages

### 1. Reschedule Page

**File**: `packages/website-template/src/app/reschedule/[token]/page.tsx`

Multi-step flow:

- **Step 1**: Verify token, show current booking details
- **Step 2**: Calendar picker with available slots (reuse existing component)
- **Step 3**: Time slot selection (reuse TimeSlotGrid)
- **Step 4**: Confirmation form with:
  - Pre-filled guest name and email (read-only)
  - Reason for rescheduling (required textarea)
  - Submit button

### 2. Cancel Page  

**File**: `packages/website-template/src/app/cancel/[token]/page.tsx`

Single page:

- Show current booking details
- Cancellation reason field (required textarea)
- Confirm cancellation button
- Success message after cancellation

### 3. Components

**File**: `packages/website-template/src/components/booking/reschedule-form.tsx`

- Similar to booking-form.tsx but with pre-filled data
- Adds "Reason for rescheduling" field
- Read-only name/email fields

**File**: `packages/website-template/src/components/booking/cancel-form.tsx`

- Shows booking summary
- Reason textarea
- Confirmation UI

## Database Schema Updates

Update `packages/website-template/src/lib/db.ts` with new operations:

- `bookingTokens.createToken(bookingId, action, expiresAt)`
- `bookingTokens.verifyToken(token, action)`
- `bookingTokens.markTokenUsed(token)`
- `bookings.updateBookingTimes(id, startTime, endTime, reason)`
- `bookings.cancelBooking(id, reason)`

## Type Definitions

**File**: `packages/website-template/src/types/booking.ts`

Add interfaces:

```typescript
export interface BookingToken {
  id: number;
  booking_id: number;
  token: string;
  action: 'reschedule' | 'cancel';
  expires_at: number;
  used: number;
  created_at: number;
}

export interface RescheduleBookingRequest {
  startTime: number;
  endTime: number;
  timezone: string;
  reason: string;
}

export interface CancelBookingRequest {
  reason: string;
}
```

## Integration with Booking Creation

Update `packages/website-template/src/app/api/bookings/create/route.ts`:

- After creating booking, generate reschedule and cancel tokens
- Pass tokens to `createCalendarEvent` to embed links in description
- Store tokens in database

## Security Considerations

- Tokens are cryptographically secure (32+ bytes)
- Tokens expire after 30 days
- Tokens are single-use (marked as used after consumption)
- Token action type verified (reschedule token can't be used for cancel)
- Rate limiting on verification endpoints (prevent brute force)

## User Experience Flow

### Reschedule:

1. Guest clicks reschedule link in calendar invite
2. Sees current booking details
3. Picks new date/time from available slots
4. Confirms with reason
5. Receives updated calendar invite with reason: "Rescheduled: [reason]"

### Cancel:

1. Guest clicks cancel link in calendar invite  
2. Sees booking details
3. Enters cancellation reason
4. Confirms cancellation
5. Receives updated calendar invite with reason: "Cancelled: [reason]"

### To-dos

- [ ] Create migration 0004 for booking_tokens table and update bookings table with reason fields
- [ ] Implement booking token generation, validation, and management utilities
- [ ] Add updateCalendarEvent function to google-calendar.ts with sendUpdates support
- [ ] Create API route to verify token validity and return booking details
- [ ] Create API route to get available slots for rescheduling with token
- [ ] Create API route to process reschedule requests with reason
- [ ] Create API route to process cancellation requests with reason
- [ ] Add database operations for tokens and booking updates to db.ts
- [ ] Add TypeScript interfaces for tokens, reschedule, and cancel requests
- [ ] Create reschedule page with multi-step flow and pre-filled form
- [ ] Create cancel page with reason field and confirmation
- [ ] Create reschedule-form component with pre-filled data and reason field
- [ ] Create cancel-form component with booking summary and reason field
- [ ] Update booking creation to generate tokens and embed links in calendar description