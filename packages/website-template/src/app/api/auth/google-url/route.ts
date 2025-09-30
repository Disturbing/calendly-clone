import { NextRequest, NextResponse } from 'next/server';
import { getGoogleAuthUrl } from '@/lib/google-oauth';

/**
 * Generate Google OAuth authorization URL
 * This keeps the client ID on the server side
 */
export async function GET(request: NextRequest) {
  try {
    const origin = request.nextUrl.origin;
    const redirectUri = `${origin}/api/auth/callback/google`;
    
    // Generate state for CSRF protection
    const state = crypto.randomUUID();
    
    // Generate the OAuth URL
    const authUrl = getGoogleAuthUrl(redirectUri, state);
    
    return NextResponse.json({ 
      authUrl,
      state 
    });
  } catch (error) {
    console.error('Failed to generate OAuth URL:', error);
    return NextResponse.json(
      { error: 'Failed to generate OAuth URL' },
      { status: 500 }
    );
  }
}

export const runtime = 'edge';
