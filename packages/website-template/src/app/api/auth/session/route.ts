import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';

/**
 * Get current session information
 */
export async function GET() {
  try {
    const session = await getSession();
    
    if (!session) {
      return NextResponse.json(
        { authenticated: false },
        { status: 401 }
      );
    }

    return NextResponse.json({
      authenticated: true,
      adminId: session.adminId,
      email: session.email,
    });
  } catch (error) {
    console.error('Session check error:', error);
    return NextResponse.json(
      { authenticated: false },
      { status: 500 }
    );
  }
}

export const runtime = 'edge';

