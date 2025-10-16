/**
 * Check if user has an active booking session
 */

import { NextResponse } from 'next/server';
import { getUserSession } from '@/lib/user-session';

export async function GET() {
  try {
    const session = await getUserSession();

    if (!session) {
      return NextResponse.json({ 
        connected: false 
      });
    }

    return NextResponse.json({ 
      connected: true,
      email: session.email,
      expiresAt: session.expiresAt,
    });
  } catch (error) {
    console.error('Failed to check user session status:', error);
    return NextResponse.json(
      { error: 'Failed to check session status' },
      { status: 500 }
    );
  }
}

