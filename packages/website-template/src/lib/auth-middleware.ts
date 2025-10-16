/**
 * Authentication Middleware
 * Provides utilities for protecting routes and checking authentication status
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSession, type SessionData } from './session';

/**
 * Error thrown when authentication is required but not present
 */
export class UnauthorizedError extends Error {
  constructor(message = 'Authentication required') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

/**
 * Require authentication for an API route
 * Returns session data if authenticated, throws UnauthorizedError otherwise
 * 
 * @example
 * export async function GET(request: NextRequest) {
 *   const session = await requireApiAuth();
 *   // ... use session.adminId
 * }
 */
export async function requireApiAuth(): Promise<SessionData> {
  const session = await getSession();
  
  if (!session) {
    throw new UnauthorizedError();
  }
  
  return session;
}

/**
 * Check if the current request is authenticated
 * Returns session data if authenticated, null otherwise
 */
export async function checkAuth(): Promise<SessionData | null> {
  return getSession();
}

/**
 * Middleware response helper for unauthorized requests
 */
export function unauthorizedResponse(message = 'Authentication required'): NextResponse {
  return NextResponse.json(
    { error: message, code: 'UNAUTHORIZED' },
    { status: 401 }
  );
}

/**
 * Middleware response helper for forbidden requests
 */
export function forbiddenResponse(message = 'Access forbidden'): NextResponse {
  return NextResponse.json(
    { error: message, code: 'FORBIDDEN' },
    { status: 403 }
  );
}

/**
 * Wrap an API route handler with authentication requirement
 * 
 * @example
 * export const GET = withAuth(async (request, session) => {
 *   // session is guaranteed to exist here
 *   return NextResponse.json({ adminId: session.adminId });
 * });
 */
export function withAuth(
  handler: (request: NextRequest, session: SessionData) => Promise<NextResponse>
) {
  return async (request: NextRequest): Promise<NextResponse> => {
    try {
      const session = await requireApiAuth();
      return handler(request, session);
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        return unauthorizedResponse(error.message);
      }
      console.error('Auth middleware error:', error);
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  };
}

