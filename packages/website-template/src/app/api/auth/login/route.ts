/**
 * GET /api/auth/login
 * 
 * Initiates Google OAuth flow for admin authentication
 * Redirects to Google's authorization page
 */

import { NextRequest, NextResponse } from 'next/server';
import { getGoogleAuthUrl } from '@/lib/google-oauth';

export const runtime = 'edge';

export async function GET(request: NextRequest) {
  try {
    // Construct redirect URI from request URL
    const origin = new URL(request.url).origin;
    const redirectUri = `${origin}/api/auth/callback/google`;
    
    // Get Google OAuth URL
    const authUrl = getGoogleAuthUrl(redirectUri);
    
    // Redirect to Google for authentication
    return NextResponse.redirect(authUrl);
  } catch (error) {
    console.error('Failed to generate auth URL:', error);
    return NextResponse.json(
      { error: 'Failed to initiate authentication' },
      { status: 500 }
    );
  }
}

