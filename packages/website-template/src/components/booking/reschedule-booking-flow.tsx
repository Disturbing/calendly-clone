'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { CalendarPicker } from './calendar-picker';
import { TimeSlotGrid } from './time-slot-grid';
import { BookingLayout, EmptyState } from './booking-layout';
import { CurrentBookingCard } from './current-booking-card';
import type { Booking } from '@/types/booking';

interface RescheduleBookingFlowProps {
  booking: Booking;
  token: string;
  onSuccess: () => void;
}

type Step = 'select-date' | 'select-time' | 'confirm';

export function RescheduleBookingFlow({ booking, token, onSuccess }: RescheduleBookingFlowProps) {
  const [currentStep, setCurrentStep] = useState<Step>('select-date');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<{
    startTime: number;
    endTime: number;
    startTimeFormatted: string;
    endTimeFormatted: string;
  } | null>(null);
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDateSelect = (date: string) => {
    setSelectedDate(date);
    setSelectedSlot(null);
    setCurrentStep('select-time');
    setError(null);
  };

  const handleSlotSelect = (slot: {
    startTime: number;
    endTime: number;
    startTimeFormatted: string;
    endTimeFormatted: string;
  }) => {
    setSelectedSlot(slot);
    setCurrentStep('confirm');
    setError(null);
  };

  const handleBack = () => {
    if (currentStep === 'select-time') {
      setCurrentStep('select-date');
      setSelectedDate(null);
    } else if (currentStep === 'confirm') {
      setCurrentStep('select-time');
      setSelectedSlot(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedSlot) {
      setError('Please select a time slot');
      return;
    }

    if (reason.trim().length < 10) {
      setError('Please provide a reason (at least 10 characters)');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/bookings/reschedule/${token}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          startTime: selectedSlot.startTime,
          endTime: selectedSlot.endTime,
          timezone: booking.timezone,
          reason: reason.trim(),
        }),
      });

      if (!response.ok) {
        const data = await response.json() as { error?: string };
        throw new Error(data.error || 'Failed to reschedule booking');
      }

      onSuccess();
    } catch (err) {
      console.error('Error rescheduling booking:', err);
      setError(err instanceof Error ? err.message : 'Failed to reschedule booking');
      setIsSubmitting(false);
    }
  };

  // Render left column (current booking info)
  const leftColumn = <CurrentBookingCard booking={booking} />;

  // Render right column based on step
  let rightColumn: React.ReactNode;

  if (currentStep === 'select-date') {
    rightColumn = <CalendarPicker selectedDate={selectedDate} onDateSelect={handleDateSelect} />;
  } else if (currentStep === 'select-time' && selectedDate) {
    rightColumn = (
      <div className="flex flex-col h-full overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          <TimeSlotGrid
            selectedDate={selectedDate}
            selectedSlot={selectedSlot}
            onSlotSelect={handleSlotSelect}
            apiEndpoint={`/api/bookings/reschedule/${token}/slots`}
          />
        </div>
        <div className="pt-4 border-t border-[#E7E5E4] mt-4">
          <Button
            type="button"
            variant="outline"
            onClick={handleBack}
            className="w-full border-[#E7E5E4] text-[#1A2332] hover:bg-[#F5F5F4]"
          >
            ← Back to Date Selection
          </Button>
        </div>
      </div>
    );
  } else if (currentStep === 'confirm' && selectedDate && selectedSlot) {
    const newDateStr = new Date(selectedDate).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    rightColumn = (
      <form onSubmit={handleSubmit} className="flex flex-col h-full">
        <div className="flex-1 overflow-y-auto space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-[#1A2332] mb-4">Confirm New Time</h3>

          {/* New time display */}
          <div className="mb-6 p-4 bg-[#E8F5E9] rounded-lg border border-[#4CAF50]/20">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <svg
                  className="w-4 h-4 text-[#4CAF50]"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span className="text-sm font-medium text-[#2E7D32]">{newDateStr}</span>
              </div>
              <div className="flex items-center gap-2">
                <svg
                  className="w-4 h-4 text-[#4CAF50]"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-sm font-medium text-[#2E7D32]">
                  {selectedSlot.startTimeFormatted} - {selectedSlot.endTimeFormatted}
                </span>
              </div>
            </div>
          </div>

          {/* Pre-filled guest info (read-only) */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-[#1A2332] mb-2">Name</label>
              <Input value={booking.guest_name} disabled className="bg-[#F5F5F4]" />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1A2332] mb-2">Email</label>
              <Input value={booking.guest_email} disabled className="bg-[#F5F5F4]" />
            </div>
          </div>

          {/* Reason field */}
          <div>
            <label htmlFor="reason" className="block text-sm font-medium text-[#1A2332] mb-2">
              Reason for Rescheduling <span className="text-[#FF6B35]">*</span>
            </label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Please let us know why you're rescheduling..."
              className="min-h-[100px] border-[#E7E5E4] focus:border-[#FF6B35] focus:ring-[#FF6B35]"
              required
              disabled={isSubmitting}
            />
            <p className="text-xs text-[#2D3E50] mt-1">
              {reason.trim().length}/10 characters minimum
            </p>
          </div>
        </div>

        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg mt-4">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        <div className="flex gap-3 pt-4 border-t border-[#E7E5E4] mt-4">
          <Button
            type="button"
            variant="outline"
            onClick={handleBack}
            disabled={isSubmitting}
            className="border-[#E7E5E4] text-[#1A2332] hover:bg-[#F5F5F4]"
          >
            ← Back
          </Button>
          <Button
            type="submit"
            className="flex-1 bg-[#FF6B35] hover:bg-[#FF5722] text-white"
            disabled={isSubmitting || reason.trim().length < 10}
          >
            {isSubmitting ? 'Rescheduling...' : 'Confirm Reschedule'}
          </Button>
        </div>
      </form>
    );
  } else {
    rightColumn = (
      <EmptyState
        icon={
          <svg
            className="w-6 h-6 text-[#FF6B35]"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        }
        title="Select a new date"
        description="Choose a date from the calendar to see available times"
      />
    );
  }

  return (
    <BookingLayout
      title="Reschedule Booking"
      subtitle="Select a new date and time that works better for you"
      leftColumn={leftColumn}
      rightColumn={rightColumn}
      footer={<p>Powered by Calendly Clone</p>}
    />
  );
}

