'use client';

/**
 * Calendar Picker Component
 * 
 * Interactive date picker for selecting booking dates
 * Shows next 21 days with sunset orange theme
 * Displays availability and disables dates with no slots
 */

import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

export interface CalendarPickerProps {
  selectedDate: string | null; // YYYY-MM-DD
  onDateSelect: (date: string) => void;
  maxDaysAhead?: number; // Default 21
  className?: string;
  onLoadError?: () => void; // Callback when availability fetch fails
}

interface DateAvailability {
  [date: string]: number; // date -> slot count
}

export function CalendarPicker({
  selectedDate,
  onDateSelect,
  maxDaysAhead = 21,
  className,
  onLoadError,
}: CalendarPickerProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [availability, setAvailability] = useState<DateAvailability>({});
  const [loadingAvailability, setLoadingAvailability] = useState(true);
  const [availabilityError, setAvailabilityError] = useState(false);

  // Helper function: Format date as YYYY-MM-DD
  const formatDateYYYYMMDD = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Generate array of dates for the next N days
  const generateDates = () => {
    const dates: Date[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i <= maxDaysAhead; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      dates.push(date);
    }

    return dates;
  };

  const dates = generateDates();

  // Fetch availability for all dates on mount
  useEffect(() => {
    const fetchAvailabilityForAllDates = async () => {
      setLoadingAvailability(true);
      setAvailabilityError(false);

      try {
        // Generate dates for fetching
        const datesToFetch: Date[] = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        for (let i = 0; i <= maxDaysAhead; i++) {
          const date = new Date(today);
          date.setDate(today.getDate() + i);
          datesToFetch.push(date);
        }

        // Fetch availability for all dates in parallel
        const availabilityPromises = datesToFetch.map(async (date) => {
          const dateString = formatDateYYYYMMDD(date);
          try {
            const response = await fetch(`/api/availability/slots?date=${dateString}`);
            if (!response.ok) {
              throw new Error('Failed to fetch');
            }
            const data = await response.json() as { slots?: Array<unknown> };
            return { date: dateString, count: data.slots?.length || 0 };
          } catch {
            // If individual date fetch fails, return 0 slots
            return { date: dateString, count: 0 };
          }
        });

        const results = await Promise.all(availabilityPromises);
        
        // Build availability map
        const availabilityMap: DateAvailability = {};
        results.forEach(({ date, count }) => {
          availabilityMap[date] = count;
        });

        setAvailability(availabilityMap);
      } catch (error) {
        console.error('Error fetching availability:', error);
        setAvailabilityError(true);
        onLoadError?.();
      } finally {
        setLoadingAvailability(false);
      }
    };

    fetchAvailabilityForAllDates();
  }, [maxDaysAhead, onLoadError]); // Re-fetch if maxDaysAhead changes

  // Group dates by week
  const weekGroups: Date[][] = [];
  let currentWeek: Date[] = [];

  dates.forEach((date, index) => {
    currentWeek.push(date);
    
    // Start new week on Sunday (day 0) or after 7 days
    if (date.getDay() === 6 || index === dates.length - 1) {
      weekGroups.push([...currentWeek]);
      currentWeek = [];
    }
  });

  const formatDayShort = (date: Date): string => {
    return date.toLocaleDateString('en-US', { weekday: 'short' });
  };

  const formatDayNumber = (date: Date): string => {
    return date.getDate().toString();
  };

  const formatMonthYear = (date: Date): string => {
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  const isToday = (date: Date): boolean => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  // Show error state if availability fetch failed
  if (availabilityError) {
    return (
      <div className={cn('w-full space-y-4', className)}>
        <div className="text-center py-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#EF4444]/10 mb-4">
            <svg
              className="w-8 h-8 text-[#EF4444]"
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
          <p className="text-lg font-semibold text-[#1A2332] mb-2">
            Oops, something went wrong
          </p>
          <p className="text-sm text-[#2D3E50] mb-4">
            It's not your fault, it's us. Please try again.
          </p>
          <Button
            onClick={() => window.location.reload()}
            className="bg-[#FF6B35] hover:bg-[#E85A28] text-white"
          >
            Refresh Page
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('w-full space-y-4', className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-[#1A2332]">
          {formatMonthYear(dates[0])}
        </h3>
      </div>

      {/* Weekday labels */}
      <div className="grid grid-cols-7 gap-2 mb-2">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <div key={day} className="text-center text-sm font-medium text-[#2D3E50]">
            {day}
          </div>
        ))}
      </div>

      {/* Date grid */}
      <div className="space-y-2">
        {loadingAvailability ? (
          // Skeleton loading state
          <>
            {Array.from({ length: 3 }).map((_, weekIndex) => (
              <div key={weekIndex} className="grid grid-cols-7 gap-2">
                {Array.from({ length: 7 }).map((_, dayIndex) => (
                  <div
                    key={dayIndex}
                    className="h-16 bg-[#F5F5F4] animate-pulse rounded-lg"
                  />
                ))}
              </div>
            ))}
          </>
        ) : (
          // Actual calendar
          weekGroups.map((week, weekIndex) => (
            <div key={weekIndex} className="grid grid-cols-7 gap-2">
              {/* Add empty cells for days before first date of week */}
              {weekIndex === 0 &&
                Array.from({ length: week[0].getDay() }).map((_, i) => (
                  <div key={`empty-${i}`} />
                ))}
              
              {week.map((date) => {
                const dateString = formatDateYYYYMMDD(date);
                const isSelected = selectedDate === dateString;
                const isTodayDate = isToday(date);
                const slotCount = availability[dateString] ?? 0;
                const hasAvailability = slotCount > 0;

                const dateButton = (
                  <Button
                    key={dateString}
                    variant={isSelected ? 'default' : 'outline'}
                    onClick={() => hasAvailability && onDateSelect(dateString)}
                    disabled={!hasAvailability}
                    className={cn(
                      'h-16 w-full flex flex-col items-center justify-center gap-1 p-2',
                      'transition-colors duration-200',
                      hasAvailability && [
                        'hover:border-[#FF6B35] hover:bg-[#FF8C61]/10',
                      ],
                      isSelected && hasAvailability && [
                        'bg-[#FF6B35] hover:bg-[#E85A28]',
                        'text-white border-[#FF6B35]',
                      ],
                      !isSelected && hasAvailability && [
                        'bg-white text-[#1A2332]',
                        'border-[#E7E5E4]',
                      ],
                      !hasAvailability && [
                        'bg-[#F5F5F4] text-[#A8A29E]',
                        'border-[#E7E5E4] cursor-not-allowed',
                        'opacity-50',
                      ]
                    )}
                  >
                    <span className="text-xs opacity-70">
                      {formatDayShort(date)}
                    </span>
                    <span className="text-lg font-semibold">
                      {formatDayNumber(date)}
                    </span>
                    {isTodayDate && !isSelected && hasAvailability && (
                      <span className="text-[10px] text-[#FF6B35] font-medium">
                        Today
                      </span>
                    )}
                  </Button>
                );

                // Wrap disabled dates with tooltip
                // Need to wrap in a div because disabled buttons don't trigger pointer events
                if (!hasAvailability) {
                  return (
                    <TooltipProvider key={dateString}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="w-full">
                            {dateButton}
                          </div>
                        </TooltipTrigger>
                        <TooltipContent 
                          className="bg-[#1A2332] text-white border-[#2D3E50] px-3 py-2"
                          sideOffset={8}
                        >
                          <div className="flex items-center gap-2">
                            <svg
                              className="w-4 h-4 text-[#FF6B35] flex-shrink-0"
                              fill="none"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span className="text-sm font-medium">No availability</span>
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  );
                }

                return dateButton;
              })}
            </div>
          ))
        )}
      </div>

      {/* Show month change if dates span multiple months */}
      {dates[dates.length - 1].getMonth() !== dates[0].getMonth() && (
        <div className="pt-4 border-t border-[#E7E5E4]">
          <p className="text-sm text-[#2D3E50] text-center">
            {formatMonthYear(dates[dates.length - 1])}
          </p>
        </div>
      )}
    </div>
  );
}

