/**
 * Token Management
 * Ensures valid access tokens for Google Calendar API calls
 * Handles automatic token refresh when tokens are expired or about to expire
 */

import { AdminDB } from './db';
import { decrypt, encrypt } from './encryption';
import { refreshAccessToken, calculateTokenExpiration } from './google-oauth';

/**
 * Error thrown when token management fails
 */
export class TokenError extends Error {
  constructor(message: string, public cause?: unknown) {
    super(message);
    this.name = 'TokenError';
  }
}

/**
 * Ensure the admin has a valid access token
 * If the token is expired or expires soon (< 5 minutes), refresh it automatically
 * 
 * @param db - D1 database instance
 * @returns Decrypted, valid access token
 * @throws TokenError if admin not found or token refresh fails
 */
export async function ensureValidToken(db: D1Database): Promise<string> {
  const adminDB = new AdminDB(db);

  // Get the admin (single-admin system)
  const admin = await adminDB.getAdmin();
  if (!admin) {
    throw new TokenError('Admin not found. Please complete setup first.');
  }

  const now = Math.floor(Date.now() / 1000);
  const timeUntilExpiry = admin.token_expires_at - now;

  // If token expires in less than 5 minutes, refresh it
  if (timeUntilExpiry < 300) {
    console.log('Access token expired or expiring soon, refreshing...');
    
    try {
      // Decrypt the refresh token
      const decryptedRefreshToken = await decrypt(admin.refresh_token);

      // Get new tokens from Google
      const newTokens = await refreshAccessToken(decryptedRefreshToken);

      // Encrypt the new access token
      const encryptedAccessToken = await encrypt(newTokens.access_token);
      
      // Calculate new expiration time
      const newExpiresAt = calculateTokenExpiration(newTokens.expires_in);

      // Update in database
      await adminDB.updateAdmin(admin.id, {
        access_token: encryptedAccessToken,
        token_expires_at: newExpiresAt,
      });

      console.log('Successfully refreshed access token');
      return newTokens.access_token; // Return decrypted token
    } catch (error) {
      console.error('Failed to refresh token:', error);
      throw new TokenError(
        'Failed to refresh access token. Admin may need to re-authenticate.',
        error
      );
    }
  }

  // Token is still valid, decrypt and return it
  try {
    const decryptedAccessToken = await decrypt(admin.access_token);
    return decryptedAccessToken;
  } catch (error) {
    console.error('Failed to decrypt access token:', error);
    throw new TokenError('Failed to decrypt access token', error);
  }
}

/**
 * Get admin information along with a valid access token
 * Useful when you need both admin details and a token
 * 
 * @param db - D1 database instance
 * @returns Admin object with decrypted access token
 * @throws TokenError if admin not found or token refresh fails
 */
export async function getAdminWithToken(db: D1Database): Promise<{
  admin: Awaited<ReturnType<AdminDB['getAdmin']>>;
  accessToken: string;
}> {
  const adminDB = new AdminDB(db);
  const admin = await adminDB.getAdmin();
  
  if (!admin) {
    throw new TokenError('Admin not found. Please complete setup first.');
  }

  const accessToken = await ensureValidToken(db);

  return { admin, accessToken };
}

