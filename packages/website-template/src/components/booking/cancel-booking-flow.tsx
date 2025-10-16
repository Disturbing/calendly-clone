'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { BookingLayout } from './booking-layout';
import { CurrentBookingCard } from './current-booking-card';
import type { Booking } from '@/types/booking';

interface CancelBookingFlowProps {
  booking: Booking;
  token: string;
  onSuccess: () => void;
}

export function CancelBookingFlow({ booking, token, onSuccess }: CancelBookingFlowProps) {
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (reason.trim().length < 10) {
      setError('Please provide a reason (at least 10 characters)');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/bookings/cancel/${token}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reason: reason.trim() }),
      });

      if (!response.ok) {
        const data = await response.json() as { error?: string };
        throw new Error(data.error || 'Failed to cancel booking');
      }

      onSuccess();
    } catch (err) {
      console.error('Error cancelling booking:', err);
      setError(err instanceof Error ? err.message : 'Failed to cancel booking');
      setIsSubmitting(false);
    }
  };

  // Left column: Current booking info
  const leftColumn = <CurrentBookingCard booking={booking} />;

  // Right column: Cancellation form
  const rightColumn = (
    <form onSubmit={handleSubmit} className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-[#1A2332] mb-4">Cancel Booking</h3>

        {/* Warning message */}
        <div className="mb-6 p-4 bg-[#FFF3E0] rounded-lg border border-[#FFB74D]/20">
          <div className="flex items-start gap-3">
            <svg
              className="w-5 h-5 text-[#F57C00] flex-shrink-0 mt-0.5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div>
              <p className="text-sm font-medium text-[#E65100] mb-1">Warning</p>
              <p className="text-sm text-[#E65100]">
                This action cannot be undone. The meeting will be removed from all attendees' calendars and they will be notified.
              </p>
            </div>
          </div>
        </div>

        {/* Reason field */}
        <div>
          <label htmlFor="reason" className="block text-sm font-medium text-[#1A2332] mb-2">
            Reason for Cancellation <span className="text-[#FF6B35]">*</span>
          </label>
          <Textarea
            id="reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Please let us know why you're cancelling..."
            className="min-h-[120px] border-[#E7E5E4] focus:border-[#FF6B35] focus:ring-[#FF6B35]"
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

      <div className="pt-4 border-t border-[#E7E5E4] mt-4">
        <Button
          type="submit"
          variant="destructive"
          className="w-full bg-red-600 hover:bg-red-700"
          disabled={isSubmitting || reason.trim().length < 10}
        >
          {isSubmitting ? 'Cancelling...' : 'Confirm Cancellation'}
        </Button>
      </div>
    </form>
  );

  return (
    <BookingLayout
      title="Cancel Booking"
      subtitle="We're sorry to see you cancel. Please let us know why."
      leftColumn={leftColumn}
      rightColumn={rightColumn}
      footer={<p>Powered by Calendly Clone</p>}
    />
  );
}

