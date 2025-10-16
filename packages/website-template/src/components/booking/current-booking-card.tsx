/**
 * Current Booking Card
 * Displays existing booking details in a styled card
 * Used in reschedule and cancel flows
 */

import type { Booking } from '@/types/booking';

interface CurrentBookingCardProps {
  booking: Booking;
  showTitle?: boolean;
}

export function CurrentBookingCard({ booking, showTitle = true }: CurrentBookingCardProps) {
  // Format date and time
  const startDate = new Date(booking.start_time * 1000);
  const endDate = new Date(booking.end_time * 1000);

  const dateStr = startDate.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const timeStr = `${startDate.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })} - ${endDate.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })}`;

  return (
    <div className="space-y-4">
      {showTitle && (
        <h3 className="text-lg font-semibold text-[#1A2332] border-b border-[#E7E5E4] pb-3">
          Current Booking
        </h3>
      )}

      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#FF8C61]/10 flex items-center justify-center">
            <svg
              className="w-4 h-4 text-[#FF6B35]"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
          <div className="flex-1">
            <p className="text-xs text-[#2D3E50] mb-1">Guest</p>
            <p className="text-sm font-medium text-[#1A2332]">{booking.guest_name}</p>
            <p className="text-xs text-[#2D3E50]">{booking.guest_email}</p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#FF8C61]/10 flex items-center justify-center">
            <svg
              className="w-4 h-4 text-[#FF6B35]"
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
          <div className="flex-1">
            <p className="text-xs text-[#2D3E50] mb-1">Date</p>
            <p className="text-sm font-medium text-[#1A2332]">{dateStr}</p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#FF8C61]/10 flex items-center justify-center">
            <svg
              className="w-4 h-4 text-[#FF6B35]"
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
          <div className="flex-1">
            <p className="text-xs text-[#2D3E50] mb-1">Time</p>
            <p className="text-sm font-medium text-[#1A2332]">{timeStr}</p>
          </div>
        </div>

        {booking.notes && (
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#FF8C61]/10 flex items-center justify-center">
              <svg
                className="w-4 h-4 text-[#FF6B35]"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-xs text-[#2D3E50] mb-1">Notes</p>
              <p className="text-sm text-[#1A2332]">{booking.notes}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

