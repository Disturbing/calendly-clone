'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { CalendarPicker } from '@/components/booking/calendar-picker';
import { TimeSlotGrid } from '@/components/booking/time-slot-grid';
import { BookingForm } from '@/components/booking/booking-form';
import { BookingConfirmation } from '@/components/booking/booking-confirmation';
import { AIBookingExperience } from '@/components/booking/ai-booking-experience';
import type { CreateBookingResponse } from '@/types/booking';

/**
 * Root page - redirects based on setup state or shows booking page
 * If admin exists: show public booking page
 * If no admin: redirect to setup
 */
export default function HomePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [adminExists, setAdminExists] = useState(false);

  // Booking mode: which experience user chose
  type BookingMode = 'choice' | 'calendar' | 'ai';
  const [bookingMode, setBookingMode] = useState<BookingMode>('choice');

  // Booking flow state (for calendar mode)
  type BookingStep = 'select-date' | 'select-time' | 'enter-info' | 'confirmed';
  const [currentStep, setCurrentStep] = useState<BookingStep>('select-date');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<{
    startTime: number;
    endTime: number;
    startTimeFormatted: string;
    endTimeFormatted: string;
  } | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<CreateBookingResponse | null>(null);

  useEffect(() => {
    async function checkSetup() {
      try {
        const response = await fetch('/api/admin/status');
        if (response.ok) {
          const data = (await response.json()) as { exists: boolean };
          if (data.exists) {
            setAdminExists(true);
          } else {
            router.push('/admin/setup');
          }
        } else {
          router.push('/admin/setup');
        }
      } catch (error) {
        console.error('Error checking admin status:', error);
        router.push('/admin/setup');
      } finally {
        setLoading(false);
      }
    }

    checkSetup();
  }, [router]);

  // Check if AI connected from OAuth callback
  useEffect(() => {
    if (searchParams.get('ai_connected') === 'true') {
      setBookingMode('ai');
    }
  }, [searchParams]);

  // Handle mode selection with URL cleanup
  const handleSelectMode = (mode: BookingMode) => {
    setBookingMode(mode);
    
    // Clean up URL query params when switching modes
    if (mode === 'calendar' || mode === 'choice') {
      const url = new URL(window.location.href);
      url.searchParams.delete('ai_connected');
      url.searchParams.delete('ai_error');
      window.history.replaceState({}, '', url.toString());
    }
  };

  // Event handlers
  const handleDateSelect = (date: string) => {
    setSelectedDate(date);
    setSelectedSlot(null);
    setCurrentStep('select-time');
  };

  const handleSlotSelect = (slot: {
    startTime: number;
    endTime: number;
    startTimeFormatted: string;
    endTimeFormatted: string;
  }) => {
    setSelectedSlot(slot);
    setCurrentStep('enter-info');
  };

  const handleBookingSuccess = (booking: CreateBookingResponse) => {
    setConfirmedBooking(booking);
    setCurrentStep('confirmed');
  };

  const handleBackFromForm = () => {
    setSelectedSlot(null);
    setCurrentStep('select-time');
  };

  const handleBookAnother = () => {
    setSelectedDate(null);
    setSelectedSlot(null);
    setConfirmedBooking(null);
    setCurrentStep('select-date');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#FAFAF9]">
        <Loader className="w-8 h-8 animate-spin text-[#FF6B35]" />
      </div>
    );
  }

  if (!adminExists) {
    return null; // Will redirect
  }

  // Render choice screen
  if (bookingMode === 'choice') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#1A2332] via-[#2D3E50] to-[#1A2332] flex items-center justify-center p-4 overflow-hidden relative">
        {/* Animated background orbs */}
        <div className="absolute inset-0 pointer-events-none">
          <motion.div
            animate={{
              scale: [1, 1.2, 1],
              rotate: 360,
            }}
            transition={{
              duration: 20,
              repeat: Infinity,
              ease: 'linear',
            }}
            className="absolute -top-1/4 -left-1/4 w-1/2 h-1/2 bg-[#FF6B35]/10 rounded-full blur-3xl"
          />
          <motion.div
            animate={{
              scale: [1, 1.3, 1],
              rotate: -360,
            }}
            transition={{
              duration: 25,
              repeat: Infinity,
              ease: 'linear',
            }}
            className="absolute -bottom-1/4 -right-1/4 w-1/2 h-1/2 bg-[#FF8C61]/10 rounded-full blur-3xl"
          />
        </div>

        <div className="max-w-6xl w-full relative z-10">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-12"
          >
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-white mb-4">
              Book a Meeting
            </h1>
            <p className="text-xl sm:text-2xl text-white/70">
              Choose your booking experience
            </p>
          </motion.div>

          {/* Two large cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
            {/* Calendar Booking Card */}
            <motion.button
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleSelectMode('calendar')}
              className="group relative bg-white/5 backdrop-blur-sm border border-white/10 rounded-3xl p-8 md:p-12 hover:bg-white/10 transition-all duration-300 hover:border-white/30"
            >
              <div className="flex flex-col items-center text-center space-y-6">
                <div className="w-20 h-20 rounded-full bg-white/10 flex items-center justify-center group-hover:bg-white/20 transition-colors">
                  <svg className="w-10 h-10 text-white/80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-2xl md:text-3xl font-bold text-white/90 mb-3">
                    Book with Calendar
                  </h2>
                  <p className="text-white/50 text-base">
                    Traditional booking experience
                  </p>
                  <p className="text-white/40 text-sm mt-2">
                    Browse and select from available time slots
                  </p>
                </div>
                <div className="pt-4">
                  <span className="text-white/60 font-medium group-hover:text-white/90 transition-colors text-sm">
                    Browse Times →
                  </span>
                </div>
              </div>
            </motion.button>

            {/* AI Booking Card - PREMIUM VERSION */}
            <motion.button
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              whileHover={{ scale: 1.08, y: -8 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleSelectMode('ai')}
              className="group relative bg-gradient-to-br from-[#FF6B35] via-[#FF8C61] to-[#FFB088] backdrop-blur-sm border-2 border-[#FF6B35] rounded-3xl p-8 md:p-12 hover:border-[#FFB088] transition-all duration-500 shadow-2xl hover:shadow-[#FF6B35]/50"
            >
              {/* Pulsing glow effect */}
              <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-[#FF6B35] to-[#FF8C61] blur-2xl opacity-40 group-hover:opacity-60 animate-pulse" />
              
              {/* Shimmer overlay */}
              <div className="absolute inset-0 rounded-3xl overflow-hidden">
                <motion.div
                  animate={{
                    x: ['-100%', '100%'],
                  }}
                  transition={{
                    duration: 3,
                    repeat: Infinity,
                    ease: 'linear',
                  }}
                  className="absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-12"
                />
              </div>

              {/* "RECOMMENDED" badge */}
              <div className="absolute -top-3 -right-3 z-10">
                <motion.div
                  animate={{ rotate: [0, 5, 0, -5, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="bg-gradient-to-r from-yellow-400 to-yellow-300 text-[#1A2332] font-bold text-xs px-4 py-1.5 rounded-full shadow-lg"
                >
                  ✨ RECOMMENDED
                </motion.div>
              </div>

              <div className="relative flex flex-col items-center text-center space-y-6">
                {/* Glowing icon */}
                <motion.div
                  animate={{ 
                    boxShadow: [
                      '0 0 20px rgba(255, 107, 53, 0.4)',
                      '0 0 40px rgba(255, 107, 53, 0.8)',
                      '0 0 20px rgba(255, 107, 53, 0.4)',
                    ]
                  }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="w-24 h-24 rounded-full bg-white flex items-center justify-center"
                >
                  <Sparkles className="w-12 h-12 text-[#FF6B35] animate-pulse" />
                </motion.div>
                
                <div>
                  <h2 className="text-2xl md:text-3xl font-bold text-white mb-3 drop-shadow-lg">
                    Book with AI
                  </h2>
                  <p className="text-white text-lg font-medium drop-shadow">
                    Instant. Smart. Effortless.
                  </p>
                  <p className="text-white/80 text-base mt-2">
                    AI analyzes both calendars and finds the perfect time in seconds
                  </p>
                </div>
                
                <div className="pt-4">
                  <motion.span
                    animate={{ x: [0, 5, 0] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                    className="text-white font-bold text-lg drop-shadow-lg inline-flex items-center gap-2"
                  >
                    Experience the Future
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                  </motion.span>
                </div>

                {/* Feature highlights */}
                <div className="grid grid-cols-2 gap-3 pt-4 w-full">
                  <div className="bg-white/20 backdrop-blur-sm rounded-lg px-3 py-2">
                    <p className="text-white text-xs font-semibold">⚡ Instant</p>
                  </div>
                  <div className="bg-white/20 backdrop-blur-sm rounded-lg px-3 py-2">
                    <p className="text-white text-xs font-semibold">🎯 Smart</p>
                  </div>
                </div>
              </div>

              {/* Extra outer glow ring */}
              <div className="absolute -inset-1 rounded-3xl bg-gradient-to-br from-[#FF6B35] to-[#FFB088] opacity-0 group-hover:opacity-30 blur-xl transition-opacity duration-500" />
            </motion.button>
          </div>

          {/* Footer note */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="text-center mt-12 space-y-4"
          >
            <motion.p
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="text-[#FF6B35] text-sm font-medium"
            >
              💡 Try AI booking for the fastest experience
            </motion.p>
            <p className="text-white/30 text-xs">
              Both options show real-time availability
            </p>
          </motion.div>
        </div>
      </div>
    );
  }

  // Render AI booking experience (full screen)
  if (bookingMode === 'ai') {
    return (
      <AIBookingExperience 
        isOpen={true} 
        onClose={() => handleSelectMode('choice')} 
      />
    );
  }

  // Render calendar booking experience (existing flow)
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FAFAF9] to-[#F5F5F4]">
      <main className="container mx-auto px-4 py-8 sm:py-12">
        {/* Header with back button */}
        <div className="text-center mb-8 sm:mb-12">
          <button
            onClick={() => handleSelectMode('choice')}
            className="mb-4 text-[#2D3E50] hover:text-[#1A2332] transition-colors inline-flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Options
          </button>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#1A2332] mb-2">Book a Meeting</h1>
          <p className="text-base sm:text-lg text-[#2D3E50]">
            Choose a time that works best for you
          </p>
        </div>

        {/* Main content */}
        <div className="max-w-6xl mx-auto">
          {currentStep === 'confirmed' && confirmedBooking ? (
            // Step 4: Confirmation
            <div className="bg-white rounded-xl shadow-lg p-6 sm:p-8 border border-[#E7E5E4]">
              <BookingConfirmation booking={confirmedBooking} onBookAnother={handleBookAnother} />
            </div>
          ) : (
            // Steps 1-3: Booking flow
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left column: Calendar */}
              <div className="bg-white rounded-xl shadow-lg p-6 border border-[#E7E5E4] lg:h-[600px] lg:overflow-y-auto">
                <CalendarPicker selectedDate={selectedDate} onDateSelect={handleDateSelect} />
              </div>

              {/* Right column: Time slots or booking form */}
              <div className="bg-white rounded-xl shadow-lg p-6 border border-[#E7E5E4] lg:h-[600px] flex flex-col overflow-hidden">
                {currentStep === 'select-date' && (
                  <div className="flex items-center justify-center h-full text-center">
                    <div className="space-y-3">
                      <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#FF8C61]/10">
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
                      </div>
                      <div>
                        <p className="text-[#1A2332] font-medium mb-1">Select a date</p>
                        <p className="text-sm text-[#2D3E50]">
                          Choose a date from the calendar to see available times
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {currentStep === 'select-time' && selectedDate && (
                  <div className="flex-1 overflow-y-auto">
                    <TimeSlotGrid
                      selectedDate={selectedDate}
                      selectedSlot={selectedSlot}
                      onSlotSelect={handleSlotSelect}
                    />
                  </div>
                )}

                {currentStep === 'enter-info' && selectedDate && selectedSlot && (
                  <div className="flex-1 overflow-y-auto">
                    <BookingForm
                      selectedDate={selectedDate}
                      selectedSlot={selectedSlot}
                      onSuccess={handleBookingSuccess}
                      onCancel={handleBackFromForm}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="text-center mt-12 text-sm text-[#2D3E50]">
          <p>Powered by Calendly Clone</p>
        </div>
      </main>
    </div>
  );
}