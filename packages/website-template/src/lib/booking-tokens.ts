/**
 * Booking Token Management
 * Generate and validate secure tokens for reschedule/cancel actions
 */

/**
 * Generate a cryptographically secure token
 * Uses Web Crypto API for secure random generation
 * Returns URL-safe base64 string (32 bytes = ~43 characters)
 */
export function generateSecureToken(): string {
  // Generate 32 random bytes
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  
  // Convert to base64 and make URL-safe
  const base64 = btoa(String.fromCharCode(...array));
  return base64
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

/**
 * Generate both reschedule and cancel tokens
 */
export function generateBookingTokens(): {
  rescheduleToken: string;
  cancelToken: string;
} {
  return {
    rescheduleToken: generateSecureToken(),
    cancelToken: generateSecureToken(),
  };
}

/**
 * Token type for validation
 */
export type TokenType = 'reschedule' | 'cancel';

/**
 * Validate token format
 * Ensures token is URL-safe base64 with expected length
 */
export function isValidTokenFormat(token: string): boolean {
  // URL-safe base64 without padding, ~43 characters
  const tokenRegex = /^[A-Za-z0-9\-_]{40,50}$/;
  return tokenRegex.test(token);
}

