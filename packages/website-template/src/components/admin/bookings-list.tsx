'use client';

/**
 * Bookings List Component
 * 
 * Displays and manages all bookings for the admin
 */

import { useEffect, useState } from 'react';
import type { Booking } from '@/types/booking';

interface BookingsListProps {
  className?: string;
}

export function BookingsList({ className }: BookingsListProps) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'past'>('upcoming');
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    async function fetchAndSyncBookings() {
      try {
        // First, fetch bookings
        const response = await fetch('/api/admin/bookings?status=all');
        
        if (!response.ok) {
          throw new Error('Failed to fetch bookings');
        }

        const data = (await response.json()) as { bookings: Booking[]; count: number };
        setBookings(data.bookings);
        
        // Then, automatically sync with Google Calendar in the background
        // This ensures we always have the latest status
        try {
          const syncResponse = await fetch('/api/admin/bookings/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ syncAll: true }),
          });

          if (syncResponse.ok) {
            // Refresh bookings after sync
            const refreshResponse = await fetch('/api/admin/bookings?status=all');
            if (refreshResponse.ok) {
              const refreshData = (await refreshResponse.json()) as { bookings: Booking[]; count: number };
              setBookings(refreshData.bookings);
            }
          }
        } catch (syncErr) {
          // Don't fail the whole page if sync fails
          console.warn('Auto-sync failed:', syncErr);
        }
      } catch (err) {
        console.error('Error fetching bookings:', err);
        setError(err instanceof Error ? err.message : 'Failed to load bookings');
      } finally {
        setLoading(false);
      }
    }

    fetchAndSyncBookings();
  }, []);

  const handleSyncAll = async () => {
    setSyncing(true);
    try {
      const response = await fetch('/api/admin/bookings/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ syncAll: true }),
      });

      if (!response.ok) {
        throw new Error('Failed to sync bookings');
      }

      // Refresh bookings after sync
      const fetchResponse = await fetch('/api/admin/bookings?status=all');
      if (fetchResponse.ok) {
        const data = (await fetchResponse.json()) as { bookings: Booking[]; count: number };
        setBookings(data.bookings);
      }
    } catch (err) {
      console.error('Error syncing bookings:', err);
      setError(err instanceof Error ? err.message : 'Failed to sync bookings');
    } finally {
      setSyncing(false);
    }
  };

  const now = Math.floor(Date.now() / 1000);

  const filteredBookings = bookings.filter((booking) => {
    if (filter === 'upcoming') {
      // Show upcoming confirmed bookings that are NOT deleted or declined
      return (
        booking.start_time >= now && 
        booking.status === 'confirmed' &&
        booking.sync_status !== 'deleted' &&
        booking.sync_status !== 'declined'
      );
    }
    if (filter === 'past') {
      return booking.start_time < now;
    }
    return true; // 'all'
  });

  const formatDateTime = (timestamp: number): string => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  if (loading) {
    return (
      <div className={`bg-white rounded-xl shadow-lg p-6 border border-[#E7E5E4] ${className || ''}`}>
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-[#F5F5F4] rounded w-1/4"></div>
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-[#F5F5F4] rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`bg-white rounded-xl shadow-lg p-6 border border-[#E7E5E4] ${className || ''}`}>
        <p className="text-red-600">Error: {error}</p>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-xl shadow-lg border border-[#E7E5E4] ${className || ''}`}>
      {/* Header */}
      <div className="p-6 border-b border-[#E7E5E4]">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-[#1A2332]">Bookings</h2>
          <span className="text-sm text-[#2D3E50]">
            {filteredBookings.length} {filter === 'all' ? 'total' : filter}
          </span>
        </div>

        {/* Filters and Sync Button */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex gap-2">
            <button
              onClick={() => setFilter('upcoming')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === 'upcoming'
                  ? 'bg-[#FF6B35] text-white'
                  : 'bg-[#F5F5F4] text-[#2D3E50] hover:bg-[#E7E5E4]'
              }`}
            >
              Upcoming
            </button>
            <button
              onClick={() => setFilter('past')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === 'past'
                  ? 'bg-[#FF6B35] text-white'
                  : 'bg-[#F5F5F4] text-[#2D3E50] hover:bg-[#E7E5E4]'
              }`}
            >
              Past
            </button>
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === 'all'
                  ? 'bg-[#FF6B35] text-white'
                  : 'bg-[#F5F5F4] text-[#2D3E50] hover:bg-[#E7E5E4]'
              }`}
            >
              All
            </button>
          </div>

          {/* Sync Button */}
          <button
            onClick={handleSyncAll}
            disabled={syncing}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <svg
              className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {syncing ? 'Syncing...' : 'Sync with Calendar'}
          </button>
        </div>
      </div>

      {/* Bookings List */}
      <div className="divide-y divide-[#E7E5E4] max-h-[600px] overflow-y-auto">
        {filteredBookings.length === 0 ? (
          <div className="p-12 text-center">
            <div className="inline-block p-4 bg-[#F5F5F4] rounded-full mb-4">
              <svg
                className="w-8 h-8 text-[#2D3E50]"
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
            <p className="text-[#2D3E50] font-medium">No {filter === 'all' ? '' : filter} bookings</p>
            <p className="text-sm text-[#78716C] mt-1">
              {filter === 'upcoming' 
                ? 'New bookings will appear here'
                : filter === 'past'
                ? 'Completed bookings will appear here'
                : 'Share your booking link to get started'}
            </p>
          </div>
        ) : (
          filteredBookings.map((booking) => (
            <div
              key={booking.id}
              className="p-6 hover:bg-[#FAFAF9] transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-[#1A2332]">{booking.guest_name}</h3>
                    <span
                      className={`px-2 py-1 rounded-md text-xs font-medium ${
                        booking.status === 'confirmed'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>
                  <p className="text-sm text-[#2D3E50] mb-1">{booking.guest_email}</p>
                  
                  {/* Additional Guests */}
                  {booking.additional_guests && (() => {
                    try {
                      const guests = JSON.parse(booking.additional_guests) as string[];
                      if (guests.length > 0) {
                        return (
                          <div className="text-sm text-[#2D3E50] mb-1 flex items-start gap-2">
                            <span className="text-[#78716C]">+</span>
                            <div>
                              {guests.map((email, idx) => (
                                <div key={idx}>{email}</div>
                              ))}
                            </div>
                          </div>
                        );
                      }
                    } catch {
                      return null;
                    }
                    return null;
                  })()}

                  <p className="text-sm text-[#78716C]">
                    {formatDateTime(booking.start_time)}
                  </p>
                  {booking.notes && (
                    <p className="text-sm text-[#2D3E50] mt-2 italic">
                      Note: {booking.notes}
                    </p>
                  )}
                </div>

                {/* Sync Status */}
                <div className="flex flex-col items-end gap-2">
                  {booking.google_event_id && booking.sync_status && (
                    <div className="flex flex-col items-end gap-1">
                      <div
                        className={`flex items-center gap-1 text-xs px-2 py-1 rounded-md ${
                          booking.sync_status === 'synced'
                            ? 'bg-green-50 text-green-700'
                            : booking.sync_status === 'deleted'
                            ? 'bg-red-50 text-red-700'
                            : booking.sync_status === 'declined'
                            ? 'bg-yellow-50 text-yellow-700'
                            : 'bg-gray-50 text-gray-700'
                        }`}
                      >
                        {booking.sync_status === 'synced' && (
                          <>
                            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                              <path
                                fillRule="evenodd"
                                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                                clipRule="evenodd"
                              />
                            </svg>
                            Synced
                          </>
                        )}
                        {booking.sync_status === 'deleted' && (
                          <>
                            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                              <path
                                fillRule="evenodd"
                                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                                clipRule="evenodd"
                              />
                            </svg>
                            Deleted
                          </>
                        )}
                        {booking.sync_status === 'declined' && (
                          <>
                            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                              <path
                                fillRule="evenodd"
                                d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                                clipRule="evenodd"
                              />
                            </svg>
                            Declined
                          </>
                        )}
                        {booking.sync_status === 'error' && (
                          <>
                            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                              <path
                                fillRule="evenodd"
                                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                                clipRule="evenodd"
                              />
                            </svg>
                            Error
                          </>
                        )}
                      </div>
                      {booking.sync_message && (
                        <p className="text-xs text-[#78716C] max-w-xs text-right">
                          {booking.sync_message}
                        </p>
                      )}
                      {booking.last_synced_at && (
                        <p className="text-xs text-[#A8A29E]">
                          Last synced: {formatDateTime(booking.last_synced_at).split(' at ')[1]}
                        </p>
                      )}
                    </div>
                  )}
                  {booking.google_event_id && !booking.sync_status && (
                    <div className="flex items-center gap-1 text-xs text-[#78716C]">
                      <svg
                        className="w-4 h-4"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z" />
                      </svg>
                      Synced (not checked)
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

