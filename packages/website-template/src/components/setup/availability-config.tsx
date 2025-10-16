'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, X, Loader } from 'lucide-react';
import { DAY_NAMES, MAX_RANGES_PER_DAY, type TimeRange } from '@/types/availability';

interface AvailabilityConfigProps {
  onComplete: () => void;
  initialData?: {
    weeklyAvailability?: Record<number, TimeRange[]>;
    slotDuration?: 15 | 30 | 60;
    timezone?: string;
  };
}

// Generate time options in 15-minute increments
function generateTimeOptions(): string[] {
  const times: string[] = [];
  for (let hour = 0; hour < 24; hour++) {
    for (let minute = 0; minute < 60; minute += 15) {
      const timeStr = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      times.push(timeStr);
    }
  }
  return times;
}

const timeOptions = generateTimeOptions();

// Format time for display (e.g., "09:00" -> "9:00 AM")
function formatTimeDisplay(time: string): string {
  const [hourStr, minuteStr] = time.split(':');
  const hour = parseInt(hourStr, 10);
  const minute = minuteStr;
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${minute} ${period}`;
}

export function AvailabilityConfig({ onComplete, initialData }: AvailabilityConfigProps) {
  const [slotDuration, setSlotDuration] = useState<15 | 30 | 60>(initialData?.slotDuration || 30);
  const [weeklyAvailability, setWeeklyAvailability] = useState<Record<number, TimeRange[]>>(
    initialData?.weeklyAvailability || {}
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Update state when initialData changes (for edit mode)
  useEffect(() => {
    if (initialData) {
      if (initialData.slotDuration) {
        setSlotDuration(initialData.slotDuration);
      }
      if (initialData.weeklyAvailability) {
        setWeeklyAvailability(initialData.weeklyAvailability);
      }
    }
  }, [initialData]);

  const addTimeRange = (dayOfWeek: number) => {
    const currentRanges = weeklyAvailability[dayOfWeek] || [];
    if (currentRanges.length >= MAX_RANGES_PER_DAY) {
      setError(`Maximum ${MAX_RANGES_PER_DAY} time ranges per day`);
      return;
    }

    setWeeklyAvailability({
      ...weeklyAvailability,
      [dayOfWeek]: [
        ...currentRanges,
        { start_time: '09:00', end_time: '17:00' },
      ],
    });
    setError(null);
  };

  const removeTimeRange = (dayOfWeek: number, index: number) => {
    const currentRanges = weeklyAvailability[dayOfWeek] || [];
    setWeeklyAvailability({
      ...weeklyAvailability,
      [dayOfWeek]: currentRanges.filter((_, i) => i !== index),
    });
  };

  const updateTimeRange = (dayOfWeek: number, index: number, field: 'start_time' | 'end_time', value: string) => {
    const currentRanges = weeklyAvailability[dayOfWeek] || [];
    const newRanges = [...currentRanges];
    newRanges[index] = { ...newRanges[index], [field]: value };

    // Validate: start_time < end_time
    if (newRanges[index].start_time >= newRanges[index].end_time) {
      setError('Start time must be before end time');
      return;
    }

    setWeeklyAvailability({
      ...weeklyAvailability,
      [dayOfWeek]: newRanges,
    });
    setError(null);
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      setError(null);

      // Validate at least one time range is set
      const totalRanges = Object.values(weeklyAvailability).flat().length;
      if (totalRanges === 0) {
        setError('Please set at least one availability time range');
        setIsSaving(false);
        return;
      }

      // Detect timezone from browser
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

      // Save to database via API
      const response = await fetch('/api/setup/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          weeklyAvailability,
          slotDuration,
          timezone,
        }),
      });

      if (!response.ok) {
        const data = await response.json() as { error?: string };
        throw new Error(data.error || 'Failed to save setup');
      }

      // Success! Move to completion screen
      onComplete();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save availability. Please try again.');
      setIsSaving(false);
      console.error('Save error:', err);
    }
  };

  // Check if we're in edit mode (have initial data)
  const isEditMode = Boolean(initialData);

  return (
    <div className="min-h-screen p-4 py-12">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-warm-gray-200">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-navy mb-2">
              {isEditMode ? 'Edit Your Availability' : 'Set Your Availability'}
            </h2>
            <p className="text-navy-light">
              Configure when you&apos;re available for bookings. You can add multiple time ranges per day.
            </p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
              {error}
            </div>
          )}

          {/* Slot Duration Selector */}
          <div className="mb-8 p-6 bg-warm-gray-50 rounded-xl">
            <label className="block text-sm font-medium text-navy mb-3">
              Booking Duration
            </label>
            <div className="grid grid-cols-3 gap-3">
              {[15, 30, 60].map((duration) => (
                <button
                  key={duration}
                  onClick={() => setSlotDuration(duration as 15 | 30 | 60)}
                  className={`p-4 rounded-lg border-2 transition-all ${
                    slotDuration === duration
                      ? 'border-[hsl(var(--sunset-orange))] bg-sunset-orange/5'
                      : 'border-warm-gray-200 hover:border-warm-gray-300'
                  }`}
                >
                  <div className="text-2xl font-bold text-navy">{duration}</div>
                  <div className="text-sm text-navy-light">minutes</div>
                </button>
              ))}
            </div>
          </div>

          {/* Weekly Availability Grid */}
          <div className="space-y-4 mb-8">
            {DAY_NAMES.map((dayName, dayOfWeek) => {
              const ranges = weeklyAvailability[dayOfWeek] || [];
              const hasRanges = ranges.length > 0;

              return (
                <div key={dayOfWeek} className="border border-warm-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-navy">{dayName}</h3>
                    {!hasRanges ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => addTimeRange(dayOfWeek)}
                      >
                        <Plus className="w-4 h-4 mr-1" />
                        Add Hours
                      </Button>
                    ) : ranges.length < MAX_RANGES_PER_DAY && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => addTimeRange(dayOfWeek)}
                      >
                        <Plus className="w-4 h-4 mr-1" />
                        Add Range
                      </Button>
                    )}
                  </div>

                  {hasRanges && (
                    <div className="space-y-2">
                      {ranges.map((range, index) => (
                        <div key={index} className="flex items-center gap-3">
                          <Select
                            value={range.start_time}
                            onValueChange={(value) =>
                              updateTimeRange(dayOfWeek, index, 'start_time', value)
                            }
                          >
                            <SelectTrigger className="flex-1">
                              <SelectValue>{formatTimeDisplay(range.start_time)}</SelectValue>
                            </SelectTrigger>
                            <SelectContent className="max-h-60">
                              {timeOptions.map((time) => (
                                <SelectItem key={time} value={time}>
                                  {formatTimeDisplay(time)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>

                          <span className="text-navy-light">to</span>

                          <Select
                            value={range.end_time}
                            onValueChange={(value) =>
                              updateTimeRange(dayOfWeek, index, 'end_time', value)
                            }
                          >
                            <SelectTrigger className="flex-1">
                              <SelectValue>{formatTimeDisplay(range.end_time)}</SelectValue>
                            </SelectTrigger>
                            <SelectContent className="max-h-60">
                              {timeOptions.map((time) => (
                                <SelectItem key={time} value={time}>
                                  {formatTimeDisplay(time)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>

                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => removeTimeRange(dayOfWeek, index)}
                            className="text-red-500 hover:text-red-600 hover:bg-red-50"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}

                  {!hasRanges && (
                    <p className="text-sm text-navy-light italic">Unavailable</p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-6 border-t border-warm-gray-200">
            <p className="text-sm text-navy-light">
              {isEditMode ? 'Update your calendar settings' : 'Step 2 of 2'}
            </p>
            <Button
              onClick={handleSave}
              disabled={isSaving}
              size="lg"
            >
              {isSaving ? (
                <>
                  <Loader className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : isEditMode ? (
                'Save Changes'
              ) : (
                'Complete Setup'
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
