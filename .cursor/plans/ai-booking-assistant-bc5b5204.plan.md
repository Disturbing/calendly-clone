<!-- bc5b5204-aec7-4540-863e-0bc7fa0116d4 6990cc07-798b-4dfb-a1e7-8f0cd1293a9e -->
# AI Booking Assistant Implementation

## Overview

Add conversational AI booking on the main booking page. Users can connect their Gmail, chat about preferences, and the AI will automatically find and book optimal meeting times.

## Architecture Components

### 1. Frontend Components

Create new components in `src/components/booking/`:

#### **ai-booking-button.tsx**

- Button component displaying "AI Suggestions" icon/text
- Toggles AI chat interface modal/panel
- Shows on the main booking page alongside calendar

#### **ai-booking-experience.tsx** 

- Full-screen modal with futuristic animations (Framer Motion)
- **Four States**:

  1. **Welcome Screen**: "Let's find the perfect time" - Text input for preferences + Connect Google button
  2. **Searching State**: Animated loading with particles/gradients - "Analyzing calendars..." 
  3. **Results State**: 3 animated cards sliding in - "Found these times for you" - Each card shows date/time with hover effects - Buttons: Select time, "Give me more", "Go back"
  4. **Booking Confirmation**: Success animation - Calendar invite sent message

- No visible chat interface (AI works behind the scenes)
- Uses `useChat` internally but doesn't display message history

### 2. User Session Management

Create `src/lib/user-session.ts`:

- Separate cookie name: `user_booking_session` (different from `admin_session`)
- Temporary session duration: 2 hours (vs 7 days for admin)
- Store: user email, access token (encrypted), token expiry, session creation time
- JWT-based like admin session but shorter-lived
- Functions:
  - `createUserSession(email, accessToken, expiresIn)`
  - `getUserSession()` 
  - `setUserSessionCookie(token)`
  - `clearUserSessionCookie()`

### 3. User OAuth Routes

Create parallel routes to admin OAuth in `src/app/api/auth/`:

#### **`user-google-url/route.ts`**

- Generate OAuth URL with same scopes as admin
- Redirect URI: `/api/auth/callback/google-user`
- State param for CSRF protection

#### **`callback/google-user/route.ts`**

- Handle OAuth callback for users (separate from admin callback)
- Exchange code for tokens
- Create temporary user session (2 hour expiry)
- Redirect back to booking page with chat open

#### **`user-disconnect/route.ts`**

- Clear user session cookie
- Return success response

### 4. AI Chat API Route

Create `src/app/api/ai/booking-chat/route.ts`:

**Core Logic**:

```typescript
import { streamText } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { z } from 'zod';
import { tool } from 'ai';
```

**AI Tools to implement**:

1. **`getUserAvailability`**: 

   - Parameters: `startDate`, `endDate`, `timezone`
   - Gets user's Google Calendar busy times using `getFreeBusy` from `google-calendar.ts`
   - Requires user session token

2. **`getAdminAvailability`**:

   - Parameters: `startDate`, `endDate`
   - Gets admin's calendar + availability rules
   - Reuses existing availability calculation logic

3. **`findCommonSlots`**:

   - Parameters: `startDate`, `endDate`, `preferredTimeOfDay` (morning/afternoon/evening), `preferredDays` (weekdays)
   - Combines user and admin busy times
   - Uses `calculateAvailableSlots` from `availability.ts`
   - Returns top 3-5 overlapping free slots

4. **`bookMeeting`**:

   - Parameters: `startTime`, `endTime`, `guestName`, `guestEmail`, `notes`
   - Creates booking in database via `POST /api/bookings/create`
   - Returns booking confirmation

**System Prompt**:

```
You are a friendly booking assistant helping schedule meetings. 
The user wants to meet with [ADMIN_NAME]. You have access to both calendars.
When the user describes their preferences, use tools to find mutual availability.
Present options clearly and wait for confirmation before booking.
```

### 5. Environment Configuration

Update `cloudflare-env.d.ts` to add:

```typescript
ANTHROPIC_API_KEY: string;
```

Update `.dev.vars` and Wrangler secrets with Anthropic API key.

### 6. UI Integration in Main Booking Page

Modify `src/app/page.tsx`:

- Import `AiBookingButton` component
- Add button in header area: "Schedule with AI" or "AI Suggestions"
- Conditionally render `AiChatInterface` modal when active
- Maintain existing calendar booking flow side-by-side

### 7. Type Definitions

Create `src/types/ai-booking.ts`:

```typescript
export interface UserSession {
  email: string;
  accessToken: string; // encrypted
  expiresAt: number;
  createdAt: number;
}

export interface AIBookingMessage {
  role: 'user' | 'assistant';
  content: string;
  toolCalls?: ToolCall[];
}

export interface CommonSlot {
  startTime: string;
  endTime: string;
  formatted: string;
  date: string;
}
```

## Implementation Order

1. **User session management** (`user-session.ts`)
2. **User OAuth routes** (google-url, callback, disconnect)
3. **AI chat API route** with tools (`booking-chat/route.ts`)
4. **AI chat UI components** (button + interface)
5. **Integration into main page** (`page.tsx`)
6. **Testing & refinement**

## Key Implementation Details

### User Session Security

- Encrypt access token using `encryption.ts` before storing in JWT
- Short 2-hour expiry for security
- Separate cookie namespace from admin
- No database persistence (in-memory via JWT only)

### AI Tool Flow (Behind the Scenes - No Chat UI)

**Step 1: User Input**

- User types: "I want to meet next week in evenings" in single text field
- User clicks "Find Times" button
- Screen transitions to animated loading state

**Step 2: AI Processing** (User sees: animated particles, gradient waves, "Analyzing calendars...")

1. AI calls `getUserAvailability(startDate, endDate)` 
2. AI calls `getAdminAvailability(startDate, endDate)`
3. AI calls `findCommonSlots(startDate, endDate, preferredTimeOfDay: 'evening')`
4. AI returns structured JSON: `[{date, time, formatted}, {date, time, formatted}, {date, time, formatted}]`

**Step 3: Results Display**

- 3 time slot cards animate in (stagger effect)
- Each card shows: Day, Date, Time with hover effects
- Buttons: "Book This Time" on each card, "Give Me More Options", "Start Over"

**Step 4: User Selects Time**

- User clicks "Book This Time" on a card
- Screen transitions to confirmation animation

**Step 5: Booking** (User sees: success animation, confetti)

1. AI calls `bookMeeting(startTime, endTime, guestName, guestEmail)`
2. Success animation completes
3. Show: "✅ Meeting Booked! Calendar invite sent to [email]"

**Alternative Flows**:

- Click "Give Me More" → AI finds next 3 slots, animate in new cards
- Click "Start Over" → Return to preference input screen

### Reusing Existing Logic

- `getFreeBusy` from `google-calendar.ts` for both user and admin
- `calculateAvailableSlots` from `availability.ts` for slot generation
- `createBooking` logic from `bookings/create/route.ts`
- Encryption from `encryption.ts` for token storage
- Session JWT pattern from `session.ts`

### Error Handling

- Token expiration: Prompt to reconnect Google
- No common slots: AI suggests expanding search criteria
- Booking conflicts: Detect via existing conflict resolution
- Network errors: Graceful retry suggestions

## Files to Create

- `src/lib/user-session.ts`
- `src/app/api/auth/user-google-url/route.ts`
- `src/app/api/auth/callback/google-user/route.ts`
- `src/app/api/auth/user-disconnect/route.ts`
- `src/app/api/ai/booking-chat/route.ts`
- `src/components/booking/ai-booking-button.tsx`
- `src/components/booking/ai-chat-interface.tsx`
- `src/types/ai-booking.ts`

## Files to Modify

- `src/app/page.tsx` - Add AI button and interface
- `cloudflare-env.d.ts` - Add ANTHROPIC_API_KEY
- `package.json` - Add @ai-sdk/anthropic dependency

### To-dos

- [ ] Install @ai-sdk/anthropic package and update environment types
- [ ] Create user-session.ts for temporary user authentication
- [ ] Create user OAuth routes (google-url, callback, disconnect)
- [ ] Create ai-booking.ts type definitions
- [ ] Build AI chat API route with Anthropic and custom tools
- [ ] Build AI booking button and chat interface components
- [ ] Integrate AI booking into main booking page