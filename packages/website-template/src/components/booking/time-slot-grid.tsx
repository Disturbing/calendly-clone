'use client';

/**
 * Time Slot Grid Component
 * 
 * Displays available time slots for a selected date
 * Handles loading states and empty states
 */

import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import type { AvailableSlotsResponse } from '@/types/booking';

export interface TimeSlotGridProps {
  selectedDate: string; // YYYY-MM-DD
  selectedSlot: { startTime: number; endTime: number } | null;
  onSlotSelect: (slot: { startTime: number; endTime: number; startTimeFormatted: string; endTimeFormatted: string }) => void;
  className?: string;
  apiEndpoint?: string; // Optional custom API endpoint (default: /api/availability/slots)
}

export function TimeSlotGrid({
  selectedDate,
  selectedSlot,
  onSlotSelect,
  className,
  apiEndpoint = '/api/availability/slots',
}: TimeSlotGridProps) {
  const [slots, setSlots] = useState<AvailableSlotsResponse['slots']>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedDate) {
      setSlots([]);
      return;
    }

    const fetchSlots = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`${apiEndpoint}?date=${selectedDate}`);

        if (!response.ok) {
          const errorData = (await response.json()) as { error?: string };
          throw new Error(errorData.error || 'Failed to fetch slots');
        }

        const data: AvailableSlotsResponse = await response.json();
        setSlots(data.slots);
      } catch (err) {
        console.error('Error fetching slots:', err);
        setError(err instanceof Error ? err.message : 'Failed to load available times');
        setSlots([]);
      } finally {
        setLoading(false);
      }
    };

    fetchSlots();
  }, [selectedDate, apiEndpoint]);

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString + 'T00:00:00');
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className={cn('w-full space-y-4', className)}>
      {/* Header */}
      <div className="border-b border-[#E7E5E4] pb-4">
        <h3 className="text-lg font-semibold text-[#1A2332]">
          {formatDate(selectedDate)}
        </h3>
        <p className="text-sm text-[#2D3E50] mt-1">
          Select an available time slot
        </p>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-12 bg-[#F5F5F4] animate-pulse rounded-lg"
            />
          ))}
        </div>
      )}

      {/* Error state */}
      {error && !loading && (
        <div className="text-center py-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#EF4444]/10 mb-4">
            <svg
              className="w-6 h-6 text-[#EF4444]"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-[#1A2332] font-medium mb-1">Unable to load times</p>
          <p className="text-sm text-[#2D3E50]">{error}</p>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && slots.length === 0 && (
        <div className="text-center py-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#F5F5F4] mb-4">
            <svg
              className="w-6 h-6 text-[#2D3E50]"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-[#1A2332] font-medium mb-1">No times available</p>
          <p className="text-sm text-[#2D3E50]">
            Please select another date
          </p>
        </div>
      )}

      {/* Slots grid */}
      {!loading && !error && slots.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[400px] overflow-y-auto">
          {slots.map((slot) => {
            const isSelected =
              selectedSlot?.startTime === slot.startTime &&
              selectedSlot?.endTime === slot.endTime;

            return (
              <Button
                key={slot.startTime}
                variant={isSelected ? 'default' : 'outline'}
                onClick={() => onSlotSelect(slot)}
                className={cn(
                  'h-12 font-medium',
                  'hover:border-[#FF6B35] hover:bg-[#FF8C61]/10',
                  'transition-colors duration-200',
                  isSelected && [
                    'bg-[#FF6B35] hover:bg-[#E85A28]',
                    'text-white border-[#FF6B35]',
                  ],
                  !isSelected && [
                    'bg-white text-[#1A2332]',
                    'border-[#E7E5E4]',
                  ]
                )}
              >
                {slot.startTimeFormatted}
              </Button>
            );
          })}
        </div>
      )}

      {/* Slot count */}
      {!loading && !error && slots.length > 0 && (
        <p className="text-xs text-[#2D3E50] text-center">
          {slots.length} time{slots.length !== 1 ? 's' : ''} available
        </p>
      )}
    </div>
  );
}

