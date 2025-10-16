'use client';

/**
 * Booking Confirmation Component
 * 
 * Success screen shown after booking is created
 * Displays booking details and provides option to book another slot
 */

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import type { CreateBookingResponse } from '@/types/booking';

export interface BookingConfirmationProps {
  booking: CreateBookingResponse;
  onBookAnother: () => void;
  className?: string;
}

export function BookingConfirmation({
  booking,
  onBookAnother,
  className,
}: BookingConfirmationProps) {
  const formatDateTime = (timestamp: number, timezone: string): string => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZone: timezone,
    });
  };

  const formatTime = (timestamp: number, timezone: string): string => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: timezone,
    });
  };

  const getDuration = (start: number, end: number): string => {
    const durationMinutes = (end - start) / 60;
    if (durationMinutes < 60) {
      return `${durationMinutes} minutes`;
    }
    const hours = Math.floor(durationMinutes / 60);
    const minutes = durationMinutes % 60;
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours} hour${hours > 1 ? 's' : ''}`;
  };

  return (
    <div className={cn('w-full max-w-2xl mx-auto space-y-6', className)}>
      {/* Success icon */}
      <div className="flex justify-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#10B981]/10">
          <svg
            className="w-8 h-8 text-[#10B981]"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path d="M5 13l4 4L19 7" />
          </svg>
        </div>
      </div>

      {/* Success message */}
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-[#1A2332]">Booking Confirmed!</h2>
        <p className="text-[#2D3E50]">{booking.message}</p>
      </div>

      {/* Booking details card */}
      <div className="bg-white border border-[#E7E5E4] rounded-lg p-6 space-y-4">
        <div className="border-b border-[#E7E5E4] pb-4">
          <h3 className="font-semibold text-[#1A2332] mb-3">Booking Details</h3>
          
          {/* Date & Time */}
          <div className="space-y-2">
            <div className="flex items-start gap-3">
              <svg
                className="w-5 h-5 text-[#FF6B35] flex-shrink-0 mt-0.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <div>
                <p className="font-medium text-[#1A2332]">
                  {formatDateTime(booking.booking.start_time, booking.booking.timezone)}
                </p>
                <p className="text-sm text-[#2D3E50]">
                  {formatTime(booking.booking.start_time, booking.booking.timezone)} -{' '}
                  {formatTime(booking.booking.end_time, booking.booking.timezone)} (
                  {getDuration(booking.booking.start_time, booking.booking.end_time)})
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Guest info */}
        <div className="space-y-2">
          <div className="flex items-start gap-3">
            <svg
              className="w-5 h-5 text-[#FF6B35] flex-shrink-0 mt-0.5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <div>
              <p className="font-medium text-[#1A2332]">{booking.booking.guest_name}</p>
              <p className="text-sm text-[#2D3E50]">{booking.booking.guest_email}</p>
            </div>
          </div>
        </div>

        {/* Notes (if provided) */}
        {booking.booking.notes && (
          <div className="space-y-2 pt-2 border-t border-[#E7E5E4]">
            <div className="flex items-start gap-3">
              <svg
                className="w-5 h-5 text-[#FF6B35] flex-shrink-0 mt-0.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
              </svg>
              <div>
                <p className="text-sm font-medium text-[#1A2332] mb-1">Notes</p>
                <p className="text-sm text-[#2D3E50]">{booking.booking.notes}</p>
              </div>
            </div>
          </div>
        )}

        {/* Timezone */}
        <div className="bg-[#F5F5F4] rounded-lg p-3">
          <p className="text-xs text-[#2D3E50]">
            <span className="font-medium">Timezone:</span> {booking.booking.timezone}
          </p>
        </div>
      </div>

      {/* What happens next */}
      <div className="bg-[#FF8C61]/10 border border-[#FF6B35]/20 rounded-lg p-4">
        <h4 className="font-semibold text-[#1A2332] mb-2">What happens next?</h4>
        <ul className="space-y-2 text-sm text-[#2D3E50]">
          <li className="flex items-start gap-2">
            <svg
              className="w-4 h-4 text-[#FF6B35] flex-shrink-0 mt-0.5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path d="M9 5l7 7-7 7" />
            </svg>
            <span>A calendar invite has been sent to your email</span>
          </li>
          <li className="flex items-start gap-2">
            <svg
              className="w-4 h-4 text-[#FF6B35] flex-shrink-0 mt-0.5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path d="M9 5l7 7-7 7" />
            </svg>
            <span>Add the event to your calendar using the invite</span>
          </li>
          <li className="flex items-start gap-2">
            <svg
              className="w-4 h-4 text-[#FF6B35] flex-shrink-0 mt-0.5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path d="M9 5l7 7-7 7" />
            </svg>
            <span>You'll receive a reminder before the meeting</span>
          </li>
        </ul>
      </div>

      {/* Actions */}
      <div className="flex justify-center pt-2">
        <Button
          onClick={onBookAnother}
          variant="outline"
          className="border-[#FF6B35] text-[#FF6B35] hover:bg-[#FF8C61]/10"
        >
          Book Another Time
        </Button>
      </div>
    </div>
  );
}

