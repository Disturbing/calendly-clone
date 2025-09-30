# Setup Guide - Calendly Clone

This guide will walk you through setting up your Calendly clone from scratch.

## 📋 Prerequisites Checklist

Before starting, make sure you have:

- [ ] Node.js 18+ installed (`node --version`)
- [ ] pnpm installed (`pnpm --version`)
- [ ] Google account
- [ ] Cloudflare account (free tier is fine)

## 🎯 Step-by-Step Setup

### Step 1: Install Dependencies

```bash
cd packages/website-template
pnpm install
```

Expected output: All packages installed successfully

---

### Step 2: Create Google Cloud Project

1. **Go to Google Cloud Console**
   - Visit: https://console.cloud.google.com/
   - Sign in with your Google account

2. **Create New Project**
   - Click "Select a project" dropdown
   - Click "New Project"
   - Name: "Calendly Clone" (or your preference)
   - Click "Create"
   - Wait for project creation (30 seconds)
   - Select your new project from the dropdown

3. **Enable Google Calendar API**
   - In left sidebar: "APIs & Services" → "Library"
   - Search: "Google Calendar API"
   - Click on it → Click "Enable"
   - Wait for API to be enabled

4. **Configure OAuth Consent Screen**
   - Left sidebar: "APIs & Services" → "OAuth consent screen"
   - Select "External"
   - Click "Create"
   
   **App Information:**
   - App name: `Calendly Clone`
   - User support email: (your email)
   - App logo: (skip for now)
   - Application home page: `http://localhost:3000`
   - Authorized domains: (leave empty for now)
   - Developer contact: (your email)
   - Click "Save and Continue"
   
   **Scopes:**
   - Click "Add or Remove Scopes"
   - Search and select:
     - ✅ `openid`
     - ✅ `email`  
     - ✅ `profile`
     - ✅ `https://www.googleapis.com/auth/calendar.events`
   - Click "Update"
   - Click "Save and Continue"
   
   **Test Users:**
   - Click "Add Users"
   - Add your email address
   - Click "Add"
   - Click "Save and Continue"
   - Click "Back to Dashboard"

5. **Create OAuth Credentials**
   - Left sidebar: "APIs & Services" → "Credentials"
   - Click "+ Create Credentials"
   - Select "OAuth client ID"
   
   **Configure OAuth Client:**
   - Application type: "Web application"
   - Name: "Calendly Clone Web Client"
   
   **Authorized redirect URIs:**
   - Click "+ Add URI"
   - Add: `http://localhost:3000/api/auth/callback/google`
   - (You'll add production URL later)
   
   - Click "Create"
   
   **IMPORTANT: Save These!**
   - ✅ Copy "Client ID" → Paste somewhere safe
   - ✅ Copy "Client Secret" → Paste somewhere safe
   - Click "OK"

---

### Step 3: Setup Cloudflare D1 Database

1. **Login to Cloudflare**
   ```bash
   pnpm wrangler login
   ```
   - Browser will open
   - Sign in to Cloudflare
   - Click "Allow"
   - Return to terminal

2. **Create D1 Database**
   ```bash
   pnpm wrangler d1 create calendly-clone
   ```
   
   Expected output:
   ```
   ✅ Successfully created DB 'calendly-clone'!
   
   [[d1_databases]]
   binding = "DB"
   database_name = "calendly-clone"
   database_id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
   ```
   
   **IMPORTANT: Copy the `database_id` value!**

3. **Update wrangler.jsonc**
   - Open `wrangler.jsonc`
   - Find the line with `PLACEHOLDER_DATABASE_ID`
   - Replace it with your `database_id` from above
   
   Example:
   ```jsonc
   "database_id": "12345678-abcd-1234-abcd-123456789abc"
   ```

4. **Run Migrations**
   ```bash
   pnpm run migrate:local
   ```
   
   Expected output:
   ```
   ✅ Successfully applied 1 migration(s)
   ```

---

### Step 4: Configure Environment Variables

1. **Generate Encryption Key**
   ```bash
   openssl rand -hex 32
   ```
   
   Copy the output (64-character hex string)

2. **Create .env File**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and fill in:
   ```bash
   GOOGLE_CLIENT_ID=your-client-id-from-step2.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your-client-secret-from-step2
   ENCRYPTION_KEY=your-64-character-hex-from-above
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```

3. **Create .dev.vars File**
   ```bash
   cp .dev.vars.example .dev.vars
   ```
   
   Edit `.dev.vars` and fill in (same values):
   ```bash
   GOOGLE_CLIENT_ID=your-client-id-from-step2.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your-client-secret-from-step2
   ENCRYPTION_KEY=your-64-character-hex-from-above
   ```

---

### Step 5: Run Development Server

```bash
pnpm dev
```

Expected output:
```
Migrations applied successfully
✓ Ready in 2.5s
○ Local:   http://localhost:3000
```

**Open http://localhost:3000 in your browser!**

---

## 🎉 Initial Setup Flow

Once you open the app:

1. **Welcome Screen**
   - Click "Get Started"

2. **Connect Google Calendar**
   - Click "Connect with Google"
   - Sign in to Google
   - Click "Allow" to grant permissions
   - You'll be redirected back

3. **Set Availability**
   - Choose booking duration (15, 30, or 60 minutes)
   - Click "Add Hours" for each day you want to be available
   - Set your time ranges (you can add up to 5 per day)
   - Click "Complete Setup"

4. **Setup Complete!**
   - Copy your booking link
   - Share it anywhere!

---

## 🚀 Deploy to Production

Once you're happy with local testing:

### 1. Set Production Secrets

```bash
# In packages/website-template directory
pnpm wrangler secret put GOOGLE_CLIENT_ID
# Paste your client ID when prompted

pnpm wrangler secret put GOOGLE_CLIENT_SECRET
# Paste your client secret when prompted

pnpm wrangler secret put ENCRYPTION_KEY
# Paste your encryption key when prompted
```

### 2. Run Production Migrations

```bash
pnpm run migrate:remote
```

### 3. Deploy to Cloudflare Pages

```bash
pnpm run deploy
```

This will output your deployment URL, like:
```
✨ Deployment complete!
🌎 https://calendly-clone-abc.pages.dev
```

### 4. Update Google OAuth

1. Go back to Google Cloud Console
2. Navigate to your OAuth client credentials
3. Edit "Authorized redirect URIs"
4. Add: `https://your-deployment-url.pages.dev/api/auth/callback/google`
5. Save

### 5. Test Production

Visit your deployment URL and run through the setup again!

---

## 🆘 Troubleshooting

### Issue: "No refresh token received"

**Solution:**
- Google only sends refresh token on first authorization
- Revoke access: https://myaccount.google.com/permissions
- Find "Calendly Clone" → Remove access
- Try setup again

### Issue: "Database not available"

**Solution:**
- Check `database_id` in `wrangler.jsonc` is correct
- Run `pnpm run migrate:local` again
- Verify `.dev.vars` file exists

### Issue: "Failed to encrypt data"

**Solution:**
- Check `ENCRYPTION_KEY` is exactly 64 characters
- Generate new one: `openssl rand -hex 32`
- Update both `.env` and `.dev.vars`

### Issue: OAuth redirect not working

**Solution:**
- Verify redirect URI in Google Cloud Console matches exactly:
  - Local: `http://localhost:3000/api/auth/callback/google`
  - Prod: `https://your-app.pages.dev/api/auth/callback/google`
- No trailing slashes!
- HTTPS required in production (HTTP only for localhost)

### Issue: Migration errors

**Solution:**
```bash
# Reset local database
rm -rf .wrangler/state

# Run migrations again
pnpm run migrate:local
```

---

## 📚 Next Steps

After successful setup:

1. **Test Booking Flow** (Coming in Phase 2)
   - Visit your booking page
   - Try booking a slot
   - Check Google Calendar

2. **Customize Settings**
   - Access `/admin` dashboard
   - Update availability
   - Change booking duration

3. **Share Your Link**
   - Add to email signature
   - Add to website
   - Share on social media

---

## 🤔 Need Help?

- Check the main [README.md](./README.md)
- Review the [PLAN.md](../../PLAN.md)
- Check Cloudflare D1 docs
- Check Google OAuth docs

---

**Happy Scheduling! 📅**
