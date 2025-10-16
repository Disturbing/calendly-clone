/**
 * Disconnect user Google session for booking
 * Clears temporary user session cookie
 */

import { NextResponse } from 'next/server';
import { clearUserSessionCookie } from '@/lib/user-session';

export async function POST() {
  try {
    await clearUserSessionCookie();

    return NextResponse.json({ 
      success: true,
      message: 'User session cleared'
    });
  } catch (error) {
    console.error('Failed to clear user session:', error);
    return NextResponse.json(
      { error: 'Failed to disconnect' },
      { status: 500 }
    );
  }
}

