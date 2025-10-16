'use client';

/**
 * Booking Statistics Component
 * 
 * Displays analytics and insights about bookings
 */

import { useEffect, useState } from 'react';

interface BookingStats {
  total: number;
  confirmed: number;
  cancelled: number;
  upcoming: number;
  past: number;
  thisWeek: number;
  thisMonth: number;
  averagePerWeek: number;
  mostPopularDays: Array<{ day: string; count: number }>;
  mostPopularTimes: Array<{ hour: number; count: number }>;
}

export function BookingStats() {
  const [stats, setStats] = useState<BookingStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchStats() {
      try {
        const response = await fetch('/api/admin/stats');
        
        if (!response.ok) {
          throw new Error('Failed to fetch stats');
        }

        const data = (await response.json()) as BookingStats;
        setStats(data);
      } catch (err) {
        console.error('Error fetching stats:', err);
        setError(err instanceof Error ? err.message : 'Failed to load statistics');
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6 border border-[#E7E5E4]">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-[#F5F5F4] rounded w-1/4"></div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-20 bg-[#F5F5F4] rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6 border border-[#E7E5E4]">
        <p className="text-red-600">Error: {error || 'Failed to load statistics'}</p>
      </div>
    );
  }

  const formatHour = (hour: number): string => {
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour}:00 ${ampm}`;
  };

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-lg p-6 border border-[#E7E5E4]">
          <p className="text-sm text-[#2D3E50] mb-1">Total Bookings</p>
          <p className="text-3xl font-bold text-[#1A2332]">{stats.total}</p>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6 border border-[#E7E5E4]">
          <p className="text-sm text-[#2D3E50] mb-1">Upcoming</p>
          <p className="text-3xl font-bold text-[#FF6B35]">{stats.upcoming}</p>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6 border border-[#E7E5E4]">
          <p className="text-sm text-[#2D3E50] mb-1">This Week</p>
          <p className="text-3xl font-bold text-[#1A2332]">{stats.thisWeek}</p>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6 border border-[#E7E5E4]">
          <p className="text-sm text-[#2D3E50] mb-1">Avg/Week</p>
          <p className="text-3xl font-bold text-[#1A2332]">{stats.averagePerWeek}</p>
        </div>
      </div>

      {/* Popular Days & Times */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Most Popular Days */}
        <div className="bg-white rounded-xl shadow-lg p-6 border border-[#E7E5E4]">
          <h3 className="text-lg font-semibold text-[#1A2332] mb-4">Most Popular Days</h3>
          {stats.mostPopularDays.length > 0 ? (
            <div className="space-y-3">
              {stats.mostPopularDays.map((day, index) => (
                <div key={day.day} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#FF6B35] text-white text-xs font-bold">
                      {index + 1}
                    </span>
                    <span className="text-[#1A2332] font-medium">{day.day}</span>
                  </div>
                  <span className="text-[#2D3E50]">{day.count} bookings</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[#2D3E50]">No bookings yet</p>
          )}
        </div>

        {/* Most Popular Times */}
        <div className="bg-white rounded-xl shadow-lg p-6 border border-[#E7E5E4]">
          <h3 className="text-lg font-semibold text-[#1A2332] mb-4">Most Popular Times</h3>
          {stats.mostPopularTimes.length > 0 ? (
            <div className="space-y-3">
              {stats.mostPopularTimes.map((time, index) => (
                <div key={time.hour} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#FF6B35] text-white text-xs font-bold">
                      {index + 1}
                    </span>
                    <span className="text-[#1A2332] font-medium">{formatHour(time.hour)}</span>
                  </div>
                  <span className="text-[#2D3E50]">{time.count} bookings</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[#2D3E50]">No bookings yet</p>
          )}
        </div>
      </div>
    </div>
  );
}

