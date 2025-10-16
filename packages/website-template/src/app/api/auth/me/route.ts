/**
 * GET /api/auth/me
 * 
 * Returns the current authenticated admin's session data
 * Returns 401 if not authenticated
 */

import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';

export const runtime = 'edge';

export async function GET() {
  try {
    const session = await getSession();
    
    if (!session) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }
    
    return NextResponse.json({
      adminId: session.adminId,
      email: session.email,
      authenticated: true,
    });
  } catch (error) {
    console.error('Session check error:', error);
    return NextResponse.json(
      { error: 'Failed to check session' },
      { status: 500 }
    );
  }
}

