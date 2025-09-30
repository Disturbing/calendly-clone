# Calendly Clone

A free, open-source alternative to Calendly built with Next.js and Cloudflare. Connect your Google Calendar and share your availability with a beautiful booking page.

## ✨ Features

- 🔗 **Google Calendar Integration** - Sync with your Google Calendar automatically
- ⏰ **Flexible Availability** - Set multiple time ranges per day
- 🎨 **Beautiful UI** - Sunset orange & navy design system
- ⚡ **Lightning Fast** - Powered by Cloudflare Workers & D1
- 🔐 **Secure** - Encrypted token storage with Web Crypto API
- 📱 **Responsive** - Works perfectly on mobile and desktop

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- pnpm (recommended) or npm
- Cloudflare account (free tier works)
- Google Cloud account (free tier works)

### 1. Clone and Install

```bash
git clone <your-repo-url>
cd calendly-clone/packages/website-template
pnpm install
```

### 2. Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project (or use existing)
3. Enable **Google Calendar API**
4. Go to "APIs & Services" → "OAuth consent screen"
   - Choose "External"
   - Fill in app name and your email
   - Add scopes: `openid`, `email`, `profile`, `calendar.events`
   - Add test users (your email)
5. Go to "Credentials" → "Create Credentials" → "OAuth client ID"
   - Application type: Web application
   - Authorized redirect URIs:
     - `http://localhost:3000/api/auth/callback/google`
     - `https://your-app.pages.dev/api/auth/callback/google` (add after deployment)
6. Copy **Client ID** and **Client Secret**

### 3. Cloudflare D1 Setup

```bash
# Login to Cloudflare
pnpm wrangler login

# Create D1 database
pnpm wrangler d1 create calendly-clone

# Copy the database_id from the output
# Update wrangler.jsonc with your database_id (replace PLACEHOLDER_DATABASE_ID)

# Run migrations locally
pnpm run migrate:local
```

### 4. Environment Variables

```bash
# Copy example files
cp .env.example .env
cp .dev.vars.example .dev.vars

# Generate encryption key
openssl rand -hex 32

# Fill in both .env and .dev.vars with:
# - GOOGLE_CLIENT_ID (from step 2)
# - GOOGLE_CLIENT_SECRET (from step 2)  
# - ENCRYPTION_KEY (generated above)
```

### 5. Run Development Server

```bash
pnpm dev
```

Visit http://localhost:3000 and complete the setup flow!

## 📦 Deployment

### Deploy to Cloudflare Pages

```bash
# Set production secrets
pnpm wrangler secret put GOOGLE_CLIENT_ID
pnpm wrangler secret put GOOGLE_CLIENT_SECRET
pnpm wrangler secret put ENCRYPTION_KEY

# Run migrations on production database
pnpm run migrate:remote

# Deploy
pnpm run deploy
```

### Update Google OAuth Redirect

After deployment, add your production URL to Google Cloud Console:
- Go to your OAuth client credentials
- Add authorized redirect URI: `https://your-app.pages.dev/api/auth/callback/google`

## 🎨 Design System

Our sunset orange & navy color scheme creates a warm, professional feel:

- **Primary**: Sunset Orange (#FF6B35)
- **Secondary**: Navy (#1A2332)
- **Neutrals**: Warm Grays (#FAFAF9 - #292524)

## 🗂️ Project Structure

```
src/
├── app/
│   ├── page.tsx                    # Root page (booking or redirect to setup)
│   ├── admin/
│   │   └── setup/
│   │       └── page.tsx           # Setup flow
│   └── api/
│       └── auth/
│           └── callback/
│               └── google/
│                   └── route.ts   # OAuth callback
├── components/
│   ├── setup/                     # Setup flow components
│   └── ui/                        # shadcn/ui components
├── lib/
│   ├── db.ts                      # D1 database client
│   ├── encryption.ts              # Token encryption
│   └── google-oauth.ts            # OAuth helpers
└── types/                         # TypeScript types
migrations/
└── 0001_initial_schema.sql       # Database schema
```

## 🛠️ Available Scripts

- `pnpm dev` - Run development server with auto-migrations
- `pnpm build` - Build for production
- `pnpm deploy` - Deploy to Cloudflare Pages
- `pnpm migrate:local` - Run migrations on local D1
- `pnpm migrate:remote` - Run migrations on production D1
- `pnpm migrate:list` - List all migrations
- `pnpm db:console` - Open local D1 console
- `pnpm lint` - Run ESLint

## 🔧 Configuration

### Booking Duration

Default slot durations: 15, 30, or 60 minutes. Configure during setup or in admin dashboard.

### Availability

- Set up to 5 time ranges per day
- Times in 15-minute increments
- Automatically validates for overlaps
- Times stored in 24-hour format (HH:MM)

### Timezone

- Auto-detected from browser on setup
- Can be updated in admin dashboard
- Availability is shown in booker's local timezone

## 🔐 Security

- OAuth tokens encrypted with AES-GCM
- Web Crypto API for encryption (Workers compatible)
- CSRF protection on OAuth flow
- Environment variables never exposed to client
- No API keys in source code

## 📝 Environment Variables

| Variable | Description | Where Used |
|----------|-------------|------------|
| `GOOGLE_CLIENT_ID` | OAuth client ID | `.env` + `.dev.vars` |
| `GOOGLE_CLIENT_SECRET` | OAuth client secret | `.env` + `.dev.vars` |
| `ENCRYPTION_KEY` | 32-byte hex key | `.env` + `.dev.vars` |
| `NEXT_PUBLIC_APP_URL` | App URL | `.env` only |

## 🤝 Contributing

Contributions welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🙏 Acknowledgments

- Built with [Next.js](https://nextjs.org/)
- Deployed on [Cloudflare](https://cloudflare.com/)
- UI components from [shadcn/ui](https://ui.shadcn.com/)
- Icons from [Lucide](https://lucide.dev/)

## 🆘 Troubleshooting

### "No refresh token received"
- Make sure OAuth request includes `access_type=offline` and `prompt=consent`
- Check that you're not already authorized (try logout from Google first)

### "Database not available"
- Verify `database_id` is set in `wrangler.jsonc`
- Run `pnpm migrate:local` to create tables
- Check `.dev.vars` file exists with proper values

### "Failed to encrypt data"
- Ensure `ENCRYPTION_KEY` is exactly 64 hex characters (32 bytes)
- Generate new key with `openssl rand -hex 32`

---

**Made with ❤️ and ☕** | [Report an Issue](https://github.com/your-repo/issues)