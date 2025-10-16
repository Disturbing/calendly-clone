import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { exchangeCodeForTokens, getGoogleUserInfo, calculateTokenExpiration } from '@/lib/google-oauth';
import { encrypt } from '@/lib/encryption';
import { createDB } from '@/lib/db';
import { createSession, setSessionCookie } from '@/lib/session';

/**
 * OAuth callback route for Google authentication
 * Handles the redirect from Google after user authorizes the app
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get('code');
    // const state = searchParams.get('state'); // TODO: Validate state for CSRF protection
    const error = searchParams.get('error');

    // Handle OAuth errors
    if (error) {
      console.error('OAuth error:', error);
      return NextResponse.redirect(
        new URL(`/admin/setup?error=${encodeURIComponent(error)}`, request.url)
      );
    }

    // Validate required parameters
    if (!code) {
      return NextResponse.redirect(
        new URL('/admin/setup?error=missing_code', request.url)
      );
    }

    // TODO: Validate state parameter (CSRF protection)
    // In production, you should verify the state matches what was stored in session

    // Build redirect URI
    const redirectUri = new URL('/api/auth/callback/google', request.url).toString();

    // Exchange authorization code for tokens
    const tokens = await exchangeCodeForTokens(code, redirectUri);

    if (!tokens.refresh_token) {
      console.error('No refresh token received from Google');
      return NextResponse.redirect(
        new URL('/admin/setup?error=no_refresh_token', request.url)
      );
    }

    // Get user info from Google
    const userInfo = await getGoogleUserInfo(tokens.access_token);

    // Encrypt tokens before storage
    const encryptedRefreshToken = await encrypt(tokens.refresh_token);
    const encryptedAccessToken = await encrypt(tokens.access_token);
    const tokenExpiresAt = calculateTokenExpiration(tokens.expires_in);
    
    // Default timezone - will be updated by user in availability config
    const timezone = 'America/New_York';

    // Save admin to database
    const { env } = await getCloudflareContext();
    const dbClient = createDB(env.DB);
    
    // Check if admin already exists
    const existingAdmin = await dbClient.admin.getAdminByGoogleId(userInfo.sub);
    
    let admin;
    if (existingAdmin) {
      // Update existing admin with new tokens
      admin = await dbClient.admin.updateAdmin(existingAdmin.id, {
        access_token: encryptedAccessToken,
        refresh_token: encryptedRefreshToken,
        token_expires_at: tokenExpiresAt,
        name: userInfo.name || undefined,
      });
      console.log('Updated existing admin:', userInfo.email);
    } else {
      // Create new admin
      admin = await dbClient.admin.createAdmin({
        google_id: userInfo.sub,
        email: userInfo.email,
        name: userInfo.name || null,
        refresh_token: encryptedRefreshToken,
        access_token: encryptedAccessToken,
        token_expires_at: tokenExpiresAt,
        scope: tokens.scope,
        timezone,
      });
      console.log('Created new admin:', userInfo.email);
    }

    // Create session for the admin
    const sessionToken = await createSession(admin.id, admin.email);
    await setSessionCookie(sessionToken);

    // Redirect to availability configuration (setup) or admin dashboard
    const redirectUrl = admin.created_at === admin.updated_at
      ? new URL('/admin/setup?step=availability', request.url)
      : new URL('/admin', request.url);
    
    return NextResponse.redirect(redirectUrl);
  } catch (err) {
    console.error('OAuth callback error:', err);
    return NextResponse.redirect(
      new URL('/admin/setup?error=auth_failed', request.url)
    );
  }
}

export const runtime = 'edge';
