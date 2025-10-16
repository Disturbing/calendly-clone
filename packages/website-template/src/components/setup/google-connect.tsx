'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Loader } from 'lucide-react';

interface GoogleConnectProps {
  onSuccess: () => void;
  errorMessage?: string | null;
}

export function GoogleConnect({ onSuccess: _onSuccess, errorMessage }: GoogleConnectProps) {
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(errorMessage || null);

  // Update error if passed from parent
  useEffect(() => {
    if (errorMessage) {
      setError(errorMessage);
    }
  }, [errorMessage]);

  const handleConnect = async () => {
    try {
      setIsConnecting(true);
      setError(null);

      // Get the OAuth URL from our API (keeps credentials server-side)
      const response = await fetch('/api/auth/google-url');
      
      if (!response.ok) {
        throw new Error('Failed to get OAuth URL');
      }

      const { authUrl, state } = await response.json() as { authUrl: string; state: string };
      
      // Store state for CSRF validation
      sessionStorage.setItem('oauth_state', state);

      // Redirect to Google OAuth
      window.location.href = authUrl;
    } catch (err) {
      setError('Failed to initiate Google connection. Please try again.');
      setIsConnecting(false);
      console.error('OAuth error:', err);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-warm-gray-200">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-full bg-sunset-orange/10 flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-navy mb-2">Connect Google Calendar</h2>
            <p className="text-navy-light">
              We&apos;ll sync with your calendar to check availability and create bookings
            </p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <Button
              onClick={handleConnect}
              disabled={isConnecting}
              className="w-full h-12 text-base"
              size="lg"
            >
              {isConnecting ? (
                <>
                  <Loader className="w-4 h-4 mr-2 animate-spin" />
                  Connecting...
                </>
              ) : (
                'Connect with Google'
              )}
            </Button>

            <div className="text-xs text-center text-navy-light space-y-1">
              <p>By connecting, you allow this app to:</p>
              <ul className="list-disc list-inside text-left pl-4">
                <li>View your calendar events</li>
                <li>Create new calendar events</li>
                <li>Access your email and name</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-6 text-center">
          <p className="text-sm text-navy-light">
            Step 1 of 2
          </p>
        </div>
      </div>
    </div>
  );
}
