export interface Admin {
  id: number;
  google_id: string;
  email: string;
  name: string | null;
  refresh_token: string; // encrypted
  access_token: string; // encrypted
  token_expires_at: number; // unix timestamp
  scope: string;
  timezone: string;
  created_at: number;
  updated_at: number;
}

export interface CreateAdminData {
  google_id: string;
  email: string;
  name: string | null;
  refresh_token: string; // Will be encrypted before storage
  access_token: string; // Will be encrypted before storage
  token_expires_at: number;
  scope: string;
  timezone: string;
}

export interface UpdateAdminData {
  access_token?: string;
  refresh_token?: string;
  token_expires_at?: number;
  timezone?: string;
  name?: string;
}

export interface GoogleTokens {
  access_token: string;
  refresh_token?: string;
  expires_in: number; // seconds until expiration
  token_type: string;
  scope: string;
}

export interface GoogleUserInfo {
  sub: string; // Google ID
  email: string;
  name?: string;
  picture?: string;
  email_verified: boolean;
}
