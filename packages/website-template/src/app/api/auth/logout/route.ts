/**
 * POST /api/auth/logout
 * 
 * Logs out the current admin by clearing their session cookie
 */

import { NextResponse } from 'next/server';
import { clearSessionCookie } from '@/lib/session';

export const runtime = 'edge';

export async function POST() {
  try {
    // Clear the session cookie
    await clearSessionCookie();
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json(
      { error: 'Failed to logout' },
      { status: 500 }
    );
  }
}
