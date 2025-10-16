/**
 * Session management for temporary user authentication (booking flow)
 * Separate from admin sessions - shorter-lived, for booking purposes only
 */

import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import type { UserSession } from '@/types/ai-booking';

const USER_SESSION_COOKIE_NAME = 'user_booking_session';
const USER_SESSION_DURATION = 2 * 60 * 60; // 2 hours in seconds

/**
 * Get the JWT secret key from Cloudflare environment
 */
async function getSecretKey(): Promise<Uint8Array> {
  const { env } = await getCloudflareContext();
  const secret = env.SESSION_SECRET as string;
  if (!secret) {
    throw new Error('SESSION_SECRET environment variable is not set');
  }
  return new TextEncoder().encode(secret);
}

/**
 * Create a temporary user session token
 * @param email User's email address
 * @param accessToken Encrypted Google access token
 * @param expiresIn Token expiry in seconds
 */
export async function createUserSession(
  email: string,
  accessToken: string,
  expiresIn: number
): Promise<string> {
  const secret = await getSecretKey();
  const now = Math.floor(Date.now() / 1000);
  
  const sessionData = {
    email,
    accessToken, // Should be encrypted before passing here
    expiresAt: now + expiresIn,
    createdAt: now,
  };

  const token = await new SignJWT(sessionData as Record<string, unknown>)
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime(`${USER_SESSION_DURATION}s`)
    .sign(secret);

  return token;
}

/**
 * Verify and decode a user session token
 */
export async function verifyUserSession(token: string): Promise<UserSession | null> {
  try {
    const secret = await getSecretKey();
    const { payload } = await jwtVerify(token, secret);
    return payload as unknown as UserSession;
  } catch (error) {
    console.error('User session verification failed:', error);
    return null;
  }
}

/**
 * Get the current user session from cookies
 */
export async function getUserSession(): Promise<UserSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(USER_SESSION_COOKIE_NAME)?.value;
  
  if (!token) {
    return null;
  }

  const session = await verifyUserSession(token);
  
  // Check if token is expired
  if (session && session.expiresAt < Math.floor(Date.now() / 1000)) {
    await clearUserSessionCookie();
    return null;
  }

  return session;
}

/**
 * Set user session cookie
 */
export async function setUserSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(USER_SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: USER_SESSION_DURATION,
    path: '/',
  });
}

/**
 * Clear user session cookie
 */
export async function clearUserSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(USER_SESSION_COOKIE_NAME);
}

/**
 * Check if user has an active session
 */
export async function hasUserSession(): Promise<boolean> {
  const session = await getUserSession();
  return session !== null;
}

