'use client';

/**
 * Admin Dashboard
 * 
 * Complete admin interface with:
 * - Authentication protection
 * - Booking statistics
 * - Bookings list
 * - Settings management
 * - Account controls
 * - URL-based tab navigation
 */

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { BookingStats } from '@/components/admin/booking-stats';
import { BookingsList } from '@/components/admin/bookings-list';
import { SettingsPanel } from '@/components/admin/settings-panel';
import { Loader } from 'lucide-react';

type Tab = 'overview' | 'bookings' | 'settings';

export default function AdminDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [loggingOut, setLoggingOut] = useState(false);

  // Check authentication
  useEffect(() => {
    async function checkAuth() {
      try {
        const response = await fetch('/api/auth/me');
        if (response.ok) {
          setAuthenticated(true);
        } else {
          // Not authenticated, redirect to login
          router.push('/admin/login');
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        router.push('/admin/login');
      } finally {
        setLoading(false);
      }
    }
    checkAuth();
  }, [router]);

  // Sync tab state with URL query parameters
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'overview' || tabParam === 'bookings' || tabParam === 'settings') {
      setActiveTab(tabParam);
    } else if (!tabParam) {
      // If no tab specified, default to overview
      setActiveTab('overview');
    }
  }, [searchParams]);

  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    // Update URL with new tab
    router.push(`/admin?tab=${tab}`, { scroll: false });
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/admin/login');
    } catch (error) {
      console.error('Logout failed:', error);
      setLoggingOut(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#FAFAF9] to-[#F5F5F4] flex items-center justify-center">
        <div className="text-center">
          <Loader className="w-8 h-8 text-[#FF6B35] animate-spin mx-auto mb-4" />
          <p className="text-[#2D3E50]">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return null; // Will redirect to login
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FAFAF9] to-[#F5F5F4]">
      {/* Header */}
      <header className="bg-white border-b border-[#E7E5E4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-[#FF6B35] to-[#FF8C61] rounded-lg">
                <svg
                  className="w-6 h-6 text-white"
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
              <h1 className="text-xl font-bold text-[#1A2332]">Admin Dashboard</h1>
            </div>

            <div className="flex items-center gap-4">
              <Button
                onClick={() => router.push('/')}
                variant="outline"
                size="sm"
                className="border-[#E7E5E4]"
              >
                View Booking Page
              </Button>
              <Button
                onClick={handleLogout}
                disabled={loggingOut}
                variant="outline"
                size="sm"
                className="border-[#E7E5E4]"
              >
                {loggingOut ? 'Logging out...' : 'Logout'}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="bg-white border-b border-[#E7E5E4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex gap-8">
            <button
              onClick={() => handleTabChange('overview')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'overview'
                  ? 'border-[#FF6B35] text-[#FF6B35]'
                  : 'border-transparent text-[#2D3E50] hover:text-[#1A2332] hover:border-[#E7E5E4]'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => handleTabChange('bookings')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'bookings'
                  ? 'border-[#FF6B35] text-[#FF6B35]'
                  : 'border-transparent text-[#2D3E50] hover:text-[#1A2332] hover:border-[#E7E5E4]'
              }`}
            >
              Bookings
            </button>
            <button
              onClick={() => handleTabChange('settings')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'settings'
                  ? 'border-[#FF6B35] text-[#FF6B35]'
                  : 'border-transparent text-[#2D3E50] hover:text-[#1A2332] hover:border-[#E7E5E4]'
              }`}
            >
              Settings
            </button>
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-bold text-[#1A2332] mb-2">Overview</h2>
              <p className="text-[#2D3E50]">
                Your booking statistics and insights
              </p>
            </div>
            <BookingStats />
          </div>
        )}

        {activeTab === 'bookings' && (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-bold text-[#1A2332] mb-2">Bookings</h2>
              <p className="text-[#2D3E50]">
                Manage all your appointments
              </p>
            </div>
            <BookingsList />
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-bold text-[#1A2332] mb-2">Settings</h2>
              <p className="text-[#2D3E50]">
                Configure your booking preferences
              </p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <SettingsPanel />
              
              {/* Quick Actions */}
              <div className="bg-white rounded-xl shadow-lg border border-[#E7E5E4]">
                <div className="p-6 border-b border-[#E7E5E4]">
                  <h3 className="text-xl font-semibold text-[#1A2332]">Quick Actions</h3>
                </div>
                <div className="p-6 space-y-4">
                  <Button
                    onClick={() => router.push('/admin/setup?step=availability')}
                    variant="outline"
                    className="w-full border-[#E7E5E4] justify-start"
                  >
                    <svg
                      className="w-5 h-5 mr-2 text-[#FF6B35]"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Edit Availability Schedule
                  </Button>

                  <Button
                    onClick={() => {
                      const url = window.location.origin;
                      navigator.clipboard.writeText(url);
                      alert('Booking link copied to clipboard!');
                    }}
                    variant="outline"
                    className="w-full border-[#E7E5E4] justify-start"
                  >
                    <svg
                      className="w-5 h-5 mr-2 text-[#FF6B35]"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    Copy Booking Link
                  </Button>

                  <Button
                    onClick={() => window.open('/', '_blank')}
                    variant="outline"
                    className="w-full border-[#E7E5E4] justify-start"
                  >
                    <svg
                      className="w-5 h-5 mr-2 text-[#FF6B35]"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                    Preview Booking Page
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
