'use client';

/**
 * Booking Form Component
 * 
 * Collects guest information and submits booking
 * Handles validation and error states
 */

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { CreateBookingRequest, CreateBookingResponse } from '@/types/booking';

export interface BookingFormProps {
  selectedDate: string; // YYYY-MM-DD
  selectedSlot: {
    startTime: number;
    endTime: number;
    startTimeFormatted: string;
    endTimeFormatted: string;
  };
  onSuccess: (booking: CreateBookingResponse) => void;
  onCancel: () => void;
  className?: string;
}

export function BookingForm({
  selectedDate,
  selectedSlot,
  onSuccess,
  onCancel,
  className,
}: BookingFormProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [additionalGuests, setAdditionalGuests] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Get user's timezone
  const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString + 'T00:00:00');
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validate
    if (!name.trim()) {
      setError('Name is required');
      return;
    }

    if (!email.trim()) {
      setError('Email is required');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Invalid email address');
      return;
    }

    // Validate additional guest emails
    const validAdditionalGuests = additionalGuests.filter((guest) => guest.trim());
    for (const guestEmail of validAdditionalGuests) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail)) {
        setError(`Invalid email address: ${guestEmail}`);
        return;
      }
    }

    setLoading(true);

    try {
      const requestBody: CreateBookingRequest = {
        guestName: name.trim(),
        guestEmail: email.trim(),
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        timezone: userTimezone,
        notes: notes.trim() || undefined,
        additionalGuests: validAdditionalGuests.length > 0 ? validAdditionalGuests : undefined,
      };

      const response = await fetch('/api/bookings/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = (await response.json()) as { error?: string };
        
        if (response.status === 409) {
          // Conflict - slot was booked by someone else
          throw new Error(errorData.error || 'This time slot is no longer available');
        }
        
        throw new Error(errorData.error || 'Failed to create booking');
      }

      const data: CreateBookingResponse = await response.json();
      onSuccess(data);
    } catch (err) {
      console.error('Booking error:', err);
      setError(err instanceof Error ? err.message : 'Failed to create booking. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={cn('w-full space-y-6', className)}>
      {/* Header */}
      <div className="border-b border-[#E7E5E4] pb-4">
        <h3 className="text-lg font-semibold text-[#1A2332]">Your Information</h3>
        <p className="text-sm text-[#2D3E50] mt-1">
          {formatDate(selectedDate)} at {selectedSlot.startTimeFormatted}
        </p>
      </div>

      {/* Error message */}
      {error && (
        <div className="bg-[#EF4444]/10 border border-[#EF4444]/20 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <svg
              className="w-5 h-5 text-[#EF4444] flex-shrink-0 mt-0.5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-sm text-[#EF4444] font-medium">{error}</p>
          </div>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Name field */}
        <div className="space-y-2">
          <label htmlFor="name" className="text-sm font-medium text-[#1A2332]">
            Full Name *
          </label>
          <Input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="John Doe"
            required
            disabled={loading}
            className="border-[#E7E5E4] focus:border-[#FF6B35] focus:ring-[#FF6B35]"
          />
        </div>

        {/* Email field */}
        <div className="space-y-2">
          <label htmlFor="email" className="text-sm font-medium text-[#1A2332]">
            Email Address *
          </label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="john@example.com"
            required
            disabled={loading}
            className="border-[#E7E5E4] focus:border-[#FF6B35] focus:ring-[#FF6B35]"
          />
          <p className="text-xs text-[#2D3E50]">
            A calendar invite will be sent to this email
          </p>
        </div>

        {/* Additional Guests */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-[#1A2332]">
            Additional Guests (Optional)
          </label>
          <div className="space-y-2">
            {additionalGuests.map((guest, index) => (
              <div key={index} className="flex gap-2">
                <Input
                  type="email"
                  value={guest}
                  onChange={(e) => {
                    const updated = [...additionalGuests];
                    updated[index] = e.target.value;
                    setAdditionalGuests(updated);
                  }}
                  placeholder="guest@example.com"
                  disabled={loading}
                  className="flex-1 border-[#E7E5E4] focus:border-[#FF6B35] focus:ring-[#FF6B35]"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => {
                    setAdditionalGuests(additionalGuests.filter((_, i) => i !== index));
                  }}
                  disabled={loading}
                  className="border-[#E7E5E4] text-[#EF4444] hover:bg-[#EF4444]/10 hover:text-[#EF4444]"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              onClick={() => setAdditionalGuests([...additionalGuests, ''])}
              disabled={loading}
              className="w-full border-[#E7E5E4] text-[#1A2332] hover:bg-[#F5F5F4]"
            >
              <svg
                className="w-4 h-4 mr-2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path d="M12 4v16m8-8H4" />
              </svg>
              Add Guest
            </Button>
          </div>
          <p className="text-xs text-[#2D3E50]">
            Additional guests will receive a calendar invite
          </p>
        </div>

        {/* Notes field (optional) */}
        <div className="space-y-2">
          <label htmlFor="notes" className="text-sm font-medium text-[#1A2332]">
            Notes (Optional)
          </label>
          <Textarea
            id="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add any additional information..."
            disabled={loading}
            rows={3}
            className="border-[#E7E5E4] focus:border-[#FF6B35] focus:ring-[#FF6B35] resize-none"
          />
        </div>

        {/* Timezone info */}
        <div className="bg-[#F5F5F4] rounded-lg p-3">
          <p className="text-xs text-[#2D3E50]">
            <span className="font-medium">Your timezone:</span> {userTimezone}
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={loading}
            className="flex-1 border-[#E7E5E4] text-[#1A2332] hover:bg-[#F5F5F4]"
          >
            Back
          </Button>
          <Button
            type="submit"
            disabled={loading}
            className="flex-1 bg-[#FF6B35] hover:bg-[#E85A28] text-white"
          >
            {loading ? (
              <>
                <svg
                  className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                Booking...
              </>
            ) : (
              'Confirm Booking'
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}

