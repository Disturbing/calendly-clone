/**
 * Google OAuth callback handler for user booking sessions
 * Creates a temporary 2-hour session for calendar access during booking
 */

import { NextRequest, NextResponse } from 'next/server';
import { exchangeCodeForTokens, getGoogleUserInfo } from '@/lib/google-oauth';
import { encrypt } from '@/lib/encryption';
import { createUserSession, setUserSessionCookie } from '@/lib/user-session';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get('code');
  const error = searchParams.get('error');
  const state = searchParams.get('state');

  // Handle OAuth errors
  if (error) {
    console.error('OAuth error:', error);
    return NextResponse.redirect(
      new URL(`/?ai_error=${encodeURIComponent('Authentication failed')}`, request.url)
    );
  }

  if (!code) {
    return NextResponse.redirect(
      new URL(`/?ai_error=${encodeURIComponent('No authorization code received')}`, request.url)
    );
  }

  try {
    // Build redirect URI from the request URL to match what was sent to Google
    const requestUrl = new URL(request.url);
    const redirectUri = `${requestUrl.protocol}//${requestUrl.host}/api/auth/callback/google-user`;
    
    console.log('User OAuth callback redirect URI:', redirectUri);
    
    // Exchange code for tokens
    const tokens = await exchangeCodeForTokens(code, redirectUri);

    if (!tokens.access_token) {
      throw new Error('No access token received from Google');
    }

    // Get user info
    const userInfo = await getGoogleUserInfo(tokens.access_token);

    // Encrypt the access token before storing
    const encryptedToken = await encrypt(tokens.access_token);

    // Create temporary user session (2 hours)
    const sessionToken = await createUserSession(
      userInfo.email,
      encryptedToken,
      tokens.expires_in
    );

    // Set session cookie
    await setUserSessionCookie(sessionToken);

    // Redirect back to booking page with AI modal open
    const redirectUrl = new URL('/', request.url);
    redirectUrl.searchParams.set('ai_connected', 'true');
    
    return NextResponse.redirect(redirectUrl);
  } catch (error) {
    console.error('User OAuth callback failed:', error);
    return NextResponse.redirect(
      new URL(`/?ai_error=${encodeURIComponent('Failed to connect calendar')}`, request.url)
    );
  }
}

