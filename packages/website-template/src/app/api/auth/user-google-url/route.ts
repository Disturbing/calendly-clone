/**
 * Generate Google OAuth URL for user booking sessions
 * Separate from admin OAuth - used for temporary booking calendar access
 */

import { NextRequest, NextResponse } from 'next/server';
import { getGoogleAuthUrl } from '@/lib/google-oauth';

export async function GET(request: NextRequest) {
  try {
    // Build redirect URI from the request URL to ensure it matches the current domain
    const requestUrl = new URL(request.url);
    const redirectUri = `${requestUrl.protocol}//${requestUrl.host}/api/auth/callback/google-user`;
    
    console.log('User OAuth redirect URI:', redirectUri);
    
    // Generate a random state for CSRF protection
    const state = crypto.randomUUID();
    
    const authUrl = getGoogleAuthUrl(redirectUri, state);

    return NextResponse.json({ 
      url: authUrl,
      state, // Frontend should store this to verify on callback
    });
  } catch (error) {
    console.error('Failed to generate user Google auth URL:', error);
    return NextResponse.json(
      { error: 'Failed to generate authentication URL' },
      { status: 500 }
    );
  }
}

