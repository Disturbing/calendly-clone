'use client';

/**
 * Admin Login Page
 * 
 * Provides Google sign-in for admin authentication
 */

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Loader } from 'lucide-react';

export default function AdminLogin() {
  const router = useRouter();

  // Check if already authenticated
  useEffect(() => {
    async function checkAuth() {
      try {
        const response = await fetch('/api/auth/me');
        if (response.ok) {
          // Already authenticated, redirect to admin dashboard
          router.push('/admin');
        }
      } catch (error) {
        // Not authenticated, stay on login page
        console.log('Not authenticated');
      }
    }
    checkAuth();
  }, [router]);

  const handleGoogleLogin = () => {
    // Redirect to Google OAuth login
    window.location.href = '/api/auth/login';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FAFAF9] to-[#F5F5F4] flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-[#E7E5E4]">
          {/* Logo/Brand */}
          <div className="text-center mb-8">
            <div className="inline-block p-4 bg-gradient-to-br from-[#FF6B35] to-[#FF8C61] rounded-2xl mb-4">
              <svg
                className="w-12 h-12 text-white"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-[#1A2332] mb-2">
              Admin Dashboard
            </h1>
            <p className="text-[#2D3E50]">
              Sign in to manage your calendar bookings
            </p>
          </div>

          {/* Sign in button */}
          <Button
            onClick={handleGoogleLogin}
            className="w-full h-12 bg-[#FF6B35] hover:bg-[#E85A28] text-white font-semibold rounded-xl transition-all duration-200 flex items-center justify-center gap-3"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Sign in with Google
          </Button>

          {/* Info */}
          <div className="mt-6 pt-6 border-t border-[#E7E5E4]">
            <p className="text-sm text-[#2D3E50] text-center">
              Only the calendar owner can access this dashboard
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-8">
          <a
            href="/"
            className="text-[#FF6B35] hover:text-[#E85A28] font-medium transition-colors"
          >
            ← Back to booking page
          </a>
        </div>
      </div>
    </div>
  );
}

