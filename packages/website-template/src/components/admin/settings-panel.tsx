'use client';

/**
 * Settings Panel Component
 * 
 * Allows editing booking configuration settings
 */

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { BookingConfig } from '@/types/booking-config';

export function SettingsPanel() {
  const [config, setConfig] = useState<BookingConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Form state
  const [maxDaysAhead, setMaxDaysAhead] = useState('21');
  const [minNoticeHours, setMinNoticeHours] = useState('6');
  const [bufferTime, setBufferTime] = useState('0');

  useEffect(() => {
    async function fetchConfig() {
      try {
        const response = await fetch('/api/admin/config');
        
        if (!response.ok) {
          throw new Error('Failed to fetch configuration');
        }

        const data = (await response.json()) as BookingConfig;
        setConfig(data);
        setMaxDaysAhead(data.max_days_ahead.toString());
        setMinNoticeHours(data.min_notice_hours.toString());
        setBufferTime(data.buffer_time.toString());
      } catch (err) {
        console.error('Error fetching config:', err);
        setError(err instanceof Error ? err.message : 'Failed to load configuration');
      } finally {
        setLoading(false);
      }
    }

    fetchConfig();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      const response = await fetch('/api/admin/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          max_days_ahead: parseInt(maxDaysAhead),
          min_notice_hours: parseInt(minNoticeHours),
          buffer_time: parseInt(bufferTime),
        }),
      });

      if (!response.ok) {
        const errorData = (await response.json()) as { error?: string };
        throw new Error(errorData.error || 'Failed to save configuration');
      }

      const updatedConfig = (await response.json()) as BookingConfig;
      setConfig(updatedConfig);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error('Error saving config:', err);
      setError(err instanceof Error ? err.message : 'Failed to save configuration');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6 border border-[#E7E5E4]">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-[#F5F5F4] rounded w-1/4"></div>
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 bg-[#F5F5F4] rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-lg border border-[#E7E5E4]">
      <div className="p-6 border-b border-[#E7E5E4]">
        <h2 className="text-xl font-semibold text-[#1A2332]">Booking Settings</h2>
        <p className="text-sm text-[#2D3E50] mt-1">
          Customize your booking rules and constraints
        </p>
      </div>

      <form onSubmit={handleSave} className="p-6 space-y-6">
        {/* Max Days Ahead */}
        <div>
          <label htmlFor="maxDaysAhead" className="block text-sm font-medium text-[#1A2332] mb-2">
            Maximum Days Ahead
          </label>
          <p className="text-xs text-[#2D3E50] mb-2">
            How far in advance can people book? (1-365 days)
          </p>
          <Input
            id="maxDaysAhead"
            type="number"
            min="1"
            max="365"
            value={maxDaysAhead}
            onChange={(e) => setMaxDaysAhead(e.target.value)}
            className="max-w-xs"
          />
        </div>

        {/* Min Notice Hours */}
        <div>
          <label htmlFor="minNoticeHours" className="block text-sm font-medium text-[#1A2332] mb-2">
            Minimum Notice (Hours)
          </label>
          <p className="text-xs text-[#2D3E50] mb-2">
            How much advance notice do you need? (0-168 hours)
          </p>
          <Input
            id="minNoticeHours"
            type="number"
            min="0"
            max="168"
            value={minNoticeHours}
            onChange={(e) => setMinNoticeHours(e.target.value)}
            className="max-w-xs"
          />
        </div>

        {/* Buffer Time */}
        <div>
          <label htmlFor="bufferTime" className="block text-sm font-medium text-[#1A2332] mb-2">
            Buffer Time (Minutes)
          </label>
          <p className="text-xs text-[#2D3E50] mb-2">
            Time between meetings for breaks (0-120 minutes)
          </p>
          <Input
            id="bufferTime"
            type="number"
            min="0"
            max="120"
            step="5"
            value={bufferTime}
            onChange={(e) => setBufferTime(e.target.value)}
            className="max-w-xs"
          />
        </div>

        {/* Error Message */}
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-sm text-green-600">Settings saved successfully!</p>
          </div>
        )}

        {/* Save Button */}
        <div className="flex gap-4 pt-4">
          <Button
            type="submit"
            disabled={saving}
            className="bg-[#FF6B35] hover:bg-[#E85A28] text-white"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (config) {
                setMaxDaysAhead(config.max_days_ahead.toString());
                setMinNoticeHours(config.min_notice_hours.toString());
                setBufferTime(config.buffer_time.toString());
              }
            }}
            className="border-[#E7E5E4]"
          >
            Reset
          </Button>
        </div>
      </form>
    </div>
  );
}

