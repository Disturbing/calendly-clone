# Calendly Clone - Project Plan

**Version:** 1.0  
**Last Updated:** September 30, 2025  
**Status:** Phase 1 - Admin Setup (In Progress)

---

## Project Overview

A simplified Calendly clone that allows a single admin to connect their Google Calendar and share a booking link with others. Designed for dead-simple deployment on Cloudflare infrastructure with a unique, non-AI-generated aesthetic.

### Core Value Proposition
- **For Admin:** Connect Google Calendar once, set availability, get shareable link
- **For Bookers:** View real-time availability, book slots instantly
- **For Deployers:** Setup on Cloudflare in minutes with clear documentation

---

## Tech Stack

### Frontend
- **Framework:** Next.js 14+ (App Router)
- **Styling:** Tailwind CSS + shadcn/ui components
- **Calendar UI:** Custom components with date-fns
- **Deployment:** Cloudflare Pages (via open-next)

### Backend
- **Runtime:** Cloudflare Workers (via open-next)
- **Database:** Cloudflare D1 (SQLite)
- **Authentication:** Google OAuth 2.0
- **Migrations:** Wrangler D1 migrations

### APIs
- **Google Calendar API** - Read/write calendar events
- **Google OAuth 2.0** - Authentication and authorization
- **Google People API** - User profile information

---

## Design System

### Color Scheme (Option D: Vibrant & Friendly)
```css
/* Primary Colors */
--sunset-orange: #FF6B35      /* Primary CTA, highlights */
--sunset-orange-dark: #E85A28  /* Hover states */
--sunset-orange-light: #FF8C61 /* Backgrounds */

/* Secondary Colors */
--navy: #1A2332               /* Text, headers */
--navy-light: #2D3E50         /* Secondary text */

/* Neutral Colors */
--warm-gray-50: #FAFAF9
--warm-gray-100: #F5F5F4
--warm-gray-200: #E7E5E4
--warm-gray-300: #D6D3D1
--warm-gray-800: #292524
--warm-gray-900: #1C1917

/* Semantic Colors */
--success: #10B981
--error: #EF4444
--warning: #F59E0B
--info: #3B82F6
```

### Typography
- **Headings:** Inter (bold, navy)
- **Body:** Inter (regular, navy-light)
- **Monospace:** JetBrains Mono (for times/codes)

### Component Patterns
- Rounded corners: 8px (medium), 12px (large cards)
- Shadows: Subtle, warm-toned
- Spacing: 4px base unit
- Buttons: Solid orange primary, outline navy secondary
- Inputs: Warm gray borders, orange focus ring

---

## Database Schema

### Migration Files
Location: `/packages/website-template/migrations/`

#### `0001_initial_schema.sql`
```sql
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
```

### Future Tables (Phase 2)
```sql
-- Bookings/appointments
CREATE TABLE bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  guest_name TEXT NOT NULL,
  guest_email TEXT NOT NULL,
  start_time INTEGER NOT NULL,      -- unix timestamp
  end_time INTEGER NOT NULL,        -- unix timestamp
  timezone TEXT NOT NULL,           -- guest's timezone
  google_event_id TEXT,             -- ID from Google Calendar
  status TEXT NOT NULL DEFAULT 'confirmed', -- confirmed, cancelled
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  FOREIGN KEY (admin_id) REFERENCES admin(id) ON DELETE CASCADE
);
```

---

## Features

### Phase 1: Admin Setup & Availability Configuration ⏳

#### 1.1 Setup Landing Page
- [ ] Create root `/` route
- [ ] Detect if admin exists in DB
- [ ] If no admin → redirect to `/admin/setup`
- [ ] If admin exists → show public booking page
- [ ] Sleek welcome design with sunset orange CTA

#### 1.2 Google OAuth Integration
- [ ] Setup OAuth callback route: `/api/auth/callback/google`
- [ ] Request scopes:
  - `openid`
  - `email`
  - `profile`
  - `https://www.googleapis.com/auth/calendar` (full calendar access including events + freebusy)
- [ ] OAuth params:
  - `access_type=offline` (get refresh token)
  - `prompt=consent` (force consent screen)
- [ ] Store encrypted tokens in D1
- [ ] Handle OAuth errors gracefully

#### 1.3 Availability Configuration UI
- [ ] Day-by-day availability grid (Sunday - Saturday)
- [ ] Time range selector per day (HH:MM format)
- [ ] Add multiple time ranges per day (max 5)
- [ ] Validation:
  - No overlapping time ranges within same day
  - Start time < end time
  - Times in 15-minute increments
- [ ] Remove time range functionality
- [ ] Slot duration selector (15, 30, or 60 minutes)
- [ ] Timezone auto-detection from browser
- [ ] Save to D1 database

#### 1.4 Setup Completion
- [ ] Success confirmation message
- [ ] Display shareable booking link
- [ ] Copy-to-clipboard functionality
- [ ] Redirect to `/admin` after short delay
- [ ] Social share options (optional)

#### 1.5 Database Setup
- [ ] Create D1 database via wrangler
- [ ] Setup migrations folder structure
- [ ] Create initial schema migration
- [ ] Add migration commands to package.json
- [ ] Auto-run migrations in dev mode

#### 1.6 Token Encryption
- [ ] Implement Web Crypto API encryption
- [ ] Encrypt refresh_token before storing
- [ ] Encrypt access_token before storing
- [ ] Decrypt when making Google API calls
- [ ] Store encryption key in environment variables

---

### Phase 2: Public Booking Interface (Next)

#### 2.1 Public Booking Page
- [ ] Display admin name and profile
- [ ] Calendar date picker
- [ ] Fetch available slots from Google Calendar
- [ ] Show availability in booker's local timezone
- [ ] Slot selection UI
- [ ] Guest information form (name, email)
- [ ] Booking confirmation

#### 2.2 Google Calendar Integration
- [ ] FreeBusy API query for availability
- [ ] Calculate open slots based on:
  - Admin's availability rules
  - Existing calendar events
  - Selected slot duration
- [ ] Create calendar event on booking
- [ ] Send invite to guest email
- [ ] Handle API errors and rate limits

#### 2.3 Token Refresh Logic
- [ ] Check if access_token is expired
- [ ] Refresh using refresh_token
- [ ] Update tokens in database
- [ ] Handle revoked tokens → prompt re-auth
- [ ] Retry failed API calls after refresh

---

### Phase 3: Admin Dashboard & Management

#### 3.1 Admin Dashboard (`/admin`)
- [ ] Authentication middleware
- [ ] Overview of upcoming bookings
- [ ] Edit availability settings
- [ ] Change slot duration
- [ ] Re-authenticate Google account
- [ ] View booking statistics

#### 3.2 Settings Management
- [ ] Update availability ranges
- [ ] Disconnect/reconnect Google Calendar
- [ ] View/copy shareable link
- [ ] Timezone preferences

---

### Phase 4: Enhancements (Future)

- [ ] Email notifications (using Cloudflare Email Workers)
- [ ] Booking cancellation/rescheduling
- [ ] Multiple event types (30min, 60min meetings)
- [ ] Custom booking page branding
- [ ] Buffer time between meetings
- [ ] Minimum notice period
- [ ] Date range limits (e.g., 30 days in advance)
- [ ] Analytics and insights
- [ ] Custom domains support
- [ ] iCal feed export

---

## File Structure

```
/packages/website-template/
├── src/
│   ├── app/
│   │   ├── page.tsx                    # Root - booking page or setup redirect
│   │   ├── layout.tsx                  # Root layout
│   │   ├── globals.css                 # Design system styles
│   │   ├── admin/
│   │   │   ├── setup/
│   │   │   │   └── page.tsx           # Admin setup flow
│   │   │   └── page.tsx               # Admin dashboard
│   │   └── api/
│   │       └── auth/
│   │           └── callback/
│   │               └── google/
│   │                   └── route.ts   # OAuth callback handler
│   ├── components/
│   │   ├── setup/
│   │   │   ├── welcome-screen.tsx
│   │   │   ├── google-connect.tsx
│   │   │   ├── availability-config.tsx
│   │   │   ├── time-range-picker.tsx
│   │   │   └── setup-complete.tsx
│   │   ├── booking/
│   │   │   ├── calendar-picker.tsx
│   │   │   ├── time-slot-grid.tsx
│   │   │   └── booking-form.tsx
│   │   ├── admin/
│   │   │   ├── dashboard.tsx
│   │   │   └── settings.tsx
│   │   └── ui/                        # shadcn components
│   ├── lib/
│   │   ├── db.ts                      # D1 database client
│   │   ├── google-oauth.ts            # OAuth helpers
│   │   ├── google-calendar.ts         # Calendar API client
│   │   ├── encryption.ts              # Token encryption/decryption
│   │   ├── availability.ts            # Availability logic
│   │   └── utils.ts                   # Utilities
│   └── types/
│       ├── admin.ts
│       ├── availability.ts
│       └── booking.ts
├── migrations/
│   └── 0001_initial_schema.sql
├── .dev.vars                          # Local environment variables (gitignored)
├── .env                               # Next.js environment variables (gitignored)
├── wrangler.jsonc                     # Cloudflare configuration
├── open-next.config.ts                # Cloudflare Pages adapter config
└── package.json
```

---

## Environment Variables

### `.dev.vars` (Cloudflare Workers local dev)
```bash
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
ENCRYPTION_KEY=your-32-byte-hex-key
```

### `.env` (Next.js local dev)
```bash
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
ENCRYPTION_KEY=your-32-byte-hex-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Production (Wrangler Secrets)
```bash
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
npx wrangler secret put ENCRYPTION_KEY
```

### Generate Encryption Key
```bash
# Generate a secure 32-byte hex key
openssl rand -hex 32
```

---

## Routing Structure

### Public Routes
- `/` - Booking page (or redirect to `/admin/setup` if not configured)

### Admin Routes
- `/admin/setup` - Initial setup flow
  - Step 1: Connect Google Account
  - Step 2: Configure Availability
  - Step 3: Setup Complete (show share link)
- `/admin` - Dashboard/settings (requires auth check)

### API Routes
- `/api/auth/callback/google` - OAuth callback
- `/api/availability` - Check available slots (Phase 2)
- `/api/booking` - Create booking (Phase 2)
- `/api/admin/refresh-token` - Refresh Google token (Phase 3)

---

## Google OAuth Setup Requirements

### Google Cloud Console Configuration

1. **OAuth Consent Screen:**
   - User type: External
   - App name: Calendly Clone
   - Scopes:
     - `openid`
     - `email`
     - `profile`
     - `https://www.googleapis.com/auth/calendar` (full calendar access)

2. **OAuth Client ID:**
   - Type: Web application
   - Authorized redirect URIs:
     - `http://localhost:3000/api/auth/callback/google`
     - `https://your-app.pages.dev/api/auth/callback/google`

3. **APIs Enabled:**
   - Google Calendar API
   - Google People API (for profile info)

### Critical OAuth Parameters
```typescript
const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
authUrl.searchParams.set('client_id', GOOGLE_CLIENT_ID);
authUrl.searchParams.set('redirect_uri', REDIRECT_URI);
authUrl.searchParams.set('response_type', 'code');
authUrl.searchParams.set('scope', 'openid email profile https://www.googleapis.com/auth/calendar');
authUrl.searchParams.set('access_type', 'offline');  // ← CRITICAL for refresh token
authUrl.searchParams.set('prompt', 'consent');       // ← CRITICAL to get refresh token
```

---

## Development Workflow

### Initial Setup
```bash
# Navigate to website template
cd packages/website-template

# Install dependencies
pnpm install

# Create D1 database
npx wrangler d1 create calendly-clone
# Copy the database_id to wrangler.jsonc

# Run migrations locally
npx wrangler d1 migrations apply DB --local

# Create environment files
cp .dev.vars.example .dev.vars
cp .env.example .env
# Fill in Google OAuth credentials

# Start development server
pnpm dev
```

### Package.json Scripts
```json
{
  "scripts": {
    "dev": "pnpm run migrate:local && next dev",
    "build": "next build",
    "start": "next start",
    "migrate:local": "wrangler d1 migrations apply DB --local",
    "migrate:remote": "wrangler d1 migrations apply DB --remote",
    "migrate:list": "wrangler d1 migrations list DB",
    "deploy": "pnpm run migrate:remote && npm run build && npx @opennext/cloudflare deploy",
    "db:shell": "wrangler d1 execute DB --local --command",
    "db:console": "wrangler d1 console DB --local"
  }
}
```

### Wrangler Configuration
```jsonc
// wrangler.jsonc
{
  "name": "calendly-clone",
  "compatibility_date": "2025-09-30",
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "calendly-clone",
      "database_id": "<your-database-id>",
      "migrations_dir": "migrations"
    }
  ]
}
```

---

## Deployment Guide (For Others)

### Prerequisites
- Cloudflare account (free tier works)
- Google Cloud account (free tier works)
- Node.js 18+ installed
- pnpm installed

### Step 1: Clone & Install
```bash
git clone <your-repo-url>
cd calendly-clone/packages/website-template
pnpm install
```

### Step 2: Google Cloud Setup
1. Create project in Google Cloud Console
2. Enable Google Calendar API
3. Configure OAuth consent screen
4. Create OAuth 2.0 credentials
5. Copy Client ID and Client Secret

### Step 3: Cloudflare Setup
```bash
# Login to Cloudflare
npx wrangler login

# Create D1 database
npx wrangler d1 create calendly-clone
# Copy the database_id to wrangler.jsonc

# Apply migrations
npx wrangler d1 migrations apply DB --remote

# Set secrets
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
npx wrangler secret put ENCRYPTION_KEY
```

### Step 4: Deploy
```bash
pnpm run build
npx @opennext/cloudflare deploy
```

### Step 5: Update Google OAuth
1. Go to Google Cloud Console
2. Add production redirect URI:
   `https://your-app.pages.dev/api/auth/callback/google`

### Step 6: Access & Setup
1. Visit `https://your-app.pages.dev`
2. Complete admin setup flow
3. Share your booking link!

---

## Development Notes

### Token Encryption Strategy
- Use Web Crypto API (available in Workers)
- AES-GCM encryption
- Store IV/salt with encrypted data
- Never log decrypted tokens

### Google API Rate Limits
- 1,000,000 requests/day (free tier)
- 500 requests/100 seconds/user
- Cache availability data when possible
- Implement exponential backoff on errors

### Timezone Handling
- Store all times in UTC in database
- Convert to admin's timezone for display
- Convert to booker's timezone on booking page
- Use IANA timezone identifiers
- Libraries: `date-fns` + `date-fns-tz`

### Validation Rules
- Max 5 time ranges per day per admin
- No overlapping ranges within same day
- Times must be in 15-minute increments
- Start time must be before end time
- Slot duration must be 15, 30, or 60 minutes

### Open Questions / Decisions Needed
- [ ] Should we support recurring bookings?
- [ ] Email provider for notifications (Cloudflare Email Workers vs SendGrid)?
- [ ] Analytics tracking (Cloudflare Analytics sufficient)?
- [ ] Multi-language support needed?

---

## Progress Tracking

### Current Sprint: Phase 1 - Admin Setup
**Started:** September 30, 2025  
**Completed:** September 30, 2025 ✅

#### Completed ✅
- [x] Project planning
- [x] Database schema design (migrations/0001_initial_schema.sql)
- [x] Design system definition and implementation (sunset orange & navy)
- [x] File structure planning and creation
- [x] TypeScript types (admin.ts, availability.ts)
- [x] Database client library (lib/db.ts)
- [x] Token encryption library (lib/encryption.ts)
- [x] Google OAuth helpers (lib/google-oauth.ts)
- [x] Environment configuration files (.env.example, .dev.vars.example)
- [x] Package.json scripts (migration commands)
- [x] Wrangler D1 configuration
- [x] Root page with setup detection
- [x] Admin setup page (multi-step flow)
- [x] Setup components:
  - [x] WelcomeScreen
  - [x] GoogleConnect
  - [x] AvailabilityConfig
  - [x] SetupComplete
- [x] OAuth callback route
- [x] Layout metadata updates
- [x] README.md with full documentation
- [x] SETUP.md with step-by-step guide

#### Next Phase: Phase 2 - Public Booking Interface
- [ ] Public booking page UI
- [ ] Google Calendar FreeBusy integration
- [ ] Available slots calculation
- [ ] Booking form
- [ ] Calendar event creation
- [ ] Token refresh logic

---

## References

### Documentation
- [Google Calendar API](https://developers.google.com/calendar/api/guides/overview)
- [Google OAuth 2.0](https://developers.google.com/identity/protocols/oauth2)
- [Cloudflare D1](https://developers.cloudflare.com/d1/)
- [Cloudflare Pages](https://developers.cloudflare.com/pages/)
- [open-next Cloudflare](https://opennext.js.org/cloudflare)
- [shadcn/ui](https://ui.shadcn.com/)

### Key Files to Review
- Google OAuth flow: `/src/lib/google-oauth.ts`
- Database queries: `/src/lib/db.ts`
- Availability logic: `/src/lib/availability.ts`

---

**Last Updated:** September 30, 2025  
**Next Review:** After Phase 1 completion

