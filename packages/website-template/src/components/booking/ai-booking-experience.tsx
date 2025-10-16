'use client';

/**
 * AI Booking Experience
 * Full-screen futuristic animated booking interface
 * States: welcome → searching → results → booking → confirmed
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Clock, Sparkles, Check, Loader2, ArrowLeft, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import type { AIBookingState, CommonSlot } from '@/types/ai-booking';

interface AIBookingExperienceProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AIBookingExperience({ isOpen, onClose }: AIBookingExperienceProps) {
  const [state, setState] = useState<AIBookingState>('welcome');
  const [userConnected, setUserConnected] = useState(false);
  const [preference, setPreference] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [slots, setSlots] = useState<CommonSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<CommonSlot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [shownSlots, setShownSlots] = useState<CommonSlot[]>([]); // Track all shown slots

  // Check user connection status on mount
  useEffect(() => {
    async function checkConnection() {
      try {
        const response = await fetch('/api/auth/user-status');
        const data = await response.json() as { connected: boolean; email?: string };
        setUserConnected(data.connected);
        if (data.connected && data.email) {
          setGuestEmail(data.email);
        }
      } catch (error) {
        console.error('Failed to check connection:', error);
      }
    }
    if (isOpen) {
      checkConnection();
    }
  }, [isOpen]);

  // Handle Google connection
  const handleConnectGoogle = async () => {
    try {
      const response = await fetch('/api/auth/user-google-url');
      const data = await response.json() as { url?: string };
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (error) {
      console.error('Failed to get Google auth URL:', error);
      setError('Failed to connect to Google');
    }
  };

  // Handle finding times
  const handleFindTimes = async (excludeSlots: CommonSlot[] = []) => {
    if (!preference.trim() || !guestName.trim() || !guestEmail.trim()) return;
    
    setState('searching');
    setError(null);
    
    try {
      // Ensure excludeSlots is always an array
      const slotsToExclude = Array.isArray(excludeSlots) ? excludeSlots : [];
      
      // Call our AI API to find slots
      const response = await fetch('/api/ai/find-slots', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          preference,
          guestName,
          guestEmail,
          excludeSlots: slotsToExclude.map(slot => ({
            startTime: slot.startTime,
            endTime: slot.endTime,
          })),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to find available times');
      }

      const data = await response.json() as { slots: CommonSlot[] };
      
      if (data.slots && data.slots.length > 0) {
        setSlots(data.slots);
        // Add these new slots to the shown list
        setShownSlots(prev => [...prev, ...data.slots]);
        setState('results');
      } else {
        setError('No more available times found. Try different preferences or a wider date range.');
        setState('error');
      }
    } catch (error) {
      console.error('Failed to find times:', error);
      setError('Failed to find available times. Please try again.');
      setState('error');
    }
  };

  // Handle slot selection
  const handleSelectSlot = (slot: CommonSlot) => {
    setSelectedSlot(slot);
    // Transition to booking confirmation
    if (guestName && guestEmail) {
      handleBookSlot(slot);
    }
  };

  // Handle booking
  const handleBookSlot = async (slot: CommonSlot) => {
    if (!guestName || !guestEmail) return;
    
    setState('booking');
    
    try {
      // Book via the regular booking API
      const response = await fetch('/api/bookings/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          guestName,
          guestEmail,
          startTime: slot.startTimestamp,
          endTime: slot.endTimestamp,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          notes: `Booked via AI Assistant - ${preference}`,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create booking');
      }

      // Move to confirmed state
      setState('confirmed');
    } catch (error) {
      console.error('Failed to book:', error);
      setError('Failed to book the meeting. Please try again.');
      setState('error');
    }
  };

  // Handle "Give me more"
  const handleGiveMore = async () => {
    setState('searching');
    // Re-run the search but exclude all previously shown slots
    handleFindTimes(shownSlots);
  };

  // Handle start over
  const handleStartOver = () => {
    setState('welcome');
    setPreference('');
    setSlots([]);
    setSelectedSlot(null);
    setError(null);
    setShownSlots([]); // Clear the shown slots history
  };

  // Close handler
  const handleClose = () => {
    handleStartOver();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-br from-[#1A2332] via-[#2D3E50] to-[#1A2332] overflow-hidden">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="h-full w-full"
      >
            {/* Animated background effects */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              <motion.div
                animate={{
                  rotate: 360,
                  scale: [1, 1.2, 1],
                }}
                transition={{
                  duration: 20,
                  repeat: Infinity,
                  ease: 'linear',
                }}
                className="absolute -top-1/2 -left-1/2 w-full h-full bg-gradient-to-r from-[#FF6B35]/20 to-transparent rounded-full blur-3xl"
              />
              <motion.div
                animate={{
                  rotate: -360,
                  scale: [1, 1.3, 1],
                }}
                transition={{
                  duration: 25,
                  repeat: Infinity,
                  ease: 'linear',
                }}
                className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-gradient-to-l from-[#FF8C61]/20 to-transparent rounded-full blur-3xl"
              />
            </div>

            {/* Back to choice button */}
            <button
              onClick={handleClose}
              className="absolute top-6 left-6 z-10 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors text-white"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="hidden sm:inline">Back to Options</span>
            </button>

            {/* Content */}
            <div className="relative h-full flex items-center justify-center p-8">
              <AnimatePresence mode="wait">
                {/* Welcome State */}
                {state === 'welcome' && (
                  <WelcomeScreen
                    key="welcome"
                    userConnected={userConnected}
                    preference={preference}
                    guestName={guestName}
                    guestEmail={guestEmail}
                    onPreferenceChange={setPreference}
                    onNameChange={setGuestName}
                    onEmailChange={setGuestEmail}
                    onFindTimes={handleFindTimes}
                    onConnectGoogle={handleConnectGoogle}
                  />
                )}

                {/* Searching State */}
                {state === 'searching' && (
                  <SearchingScreen key="searching" />
                )}

                {/* Results State */}
                {state === 'results' && (
                  <ResultsScreen
                    key="results"
                    slots={slots}
                    guestName={guestName}
                    guestEmail={guestEmail}
                    onNameChange={setGuestName}
                    onEmailChange={setGuestEmail}
                    onSelectSlot={handleSelectSlot}
                    onGiveMore={handleGiveMore}
                    onStartOver={handleStartOver}
                  />
                )}

                {/* Booking State */}
                {state === 'booking' && (
                  <BookingScreen key="booking" slot={selectedSlot} />
                )}

                {/* Confirmed State */}
                {state === 'confirmed' && (
                  <ConfirmedScreen key="confirmed" slot={selectedSlot} email={guestEmail} onClose={handleClose} />
                )}

                {/* Error State */}
                {state === 'error' && (
                  <ErrorScreen key="error" error={error} onRetry={handleStartOver} />
                )}
              </AnimatePresence>
            </div>
          </motion.div>
    </div>
  );
}

// Welcome Screen Component
function WelcomeScreen({
  userConnected,
  preference,
  guestName,
  guestEmail,
  onPreferenceChange,
  onNameChange,
  onEmailChange,
  onFindTimes,
  onConnectGoogle,
}: {
  userConnected: boolean;
  preference: string;
  guestName: string;
  guestEmail: string;
  onPreferenceChange: (value: string) => void;
  onNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onFindTimes: () => void;
  onConnectGoogle: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="w-full max-w-2xl space-y-8 text-center"
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', delay: 0.2 }}
      >
        <Sparkles className="w-16 h-16 text-[#FF6B35] mx-auto mb-6" />
      </motion.div>

      <motion.h1
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="text-4xl sm:text-5xl font-bold text-white mb-4"
      >
        Let's Find the Perfect Time
      </motion.h1>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="text-xl text-white/70 mb-8"
      >
        AI will analyze both calendars to find optimal meeting times
      </motion.p>

      {!userConnected ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5 }}
          className="space-y-4"
        >
          <p className="text-white/60 text-sm">
            First, connect your Google Calendar to see mutual availability
          </p>
          <Button
            onClick={onConnectGoogle}
            size="lg"
            className="bg-white text-[#1A2332] hover:bg-white/90 font-semibold px-8 py-6 text-lg"
          >
            <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24">
              <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Connect Google Calendar
          </Button>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5 }}
          className="space-y-6"
        >
          <div className="space-y-4">
            <div className="text-left space-y-2">
              <label className="text-white/80 text-sm font-medium">Your Name</label>
              <Input
                value={guestName}
                onChange={(e) => onNameChange(e.target.value)}
                placeholder="John Doe"
                className="bg-white/10 border-white/20 text-white placeholder:text-white/40 focus:border-[#FF6B35] focus:ring-[#FF6B35]"
              />
            </div>

            <div className="text-left space-y-2">
              <label className="text-white/80 text-sm font-medium">Your Email</label>
              <Input
                type="email"
                value={guestEmail}
                onChange={(e) => onEmailChange(e.target.value)}
                placeholder="john@example.com"
                className="bg-white/10 border-white/20 text-white placeholder:text-white/40 focus:border-[#FF6B35] focus:ring-[#FF6B35]"
              />
            </div>

            <div className="text-left space-y-2">
              <label className="text-white/80 text-sm font-medium">When would you like to meet?</label>
              <Textarea
                value={preference}
                onChange={(e) => onPreferenceChange(e.target.value)}
                placeholder="e.g., Next week in the evenings, Tuesday or Wednesday afternoon, etc."
                rows={3}
                className="bg-white/10 border-white/20 text-white placeholder:text-white/40 focus:border-[#FF6B35] focus:ring-[#FF6B35] resize-none"
              />
            </div>
          </div>

          <Button
            onClick={onFindTimes}
            disabled={!preference.trim() || !guestName.trim() || !guestEmail.trim()}
            size="lg"
            className="w-full bg-gradient-to-r from-[#FF6B35] to-[#FF8C61] hover:from-[#E85A28] hover:to-[#FF6B35] text-white font-semibold px-8 py-6 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Find Available Times
            <Sparkles className="w-5 h-5 ml-2" />
          </Button>

          <p className="text-white/40 text-xs">
            ✓ Calendar connected
          </p>
        </motion.div>
      )}
    </motion.div>
  );
}

// Searching Screen Component
function SearchingScreen() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="text-center space-y-8"
    >
      <motion.div
        animate={{
          rotate: 360,
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: 'linear',
        }}
        className="w-24 h-24 mx-auto"
      >
        <Sparkles className="w-24 h-24 text-[#FF6B35]" />
      </motion.div>

      <motion.h2
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="text-3xl font-bold text-white"
      >
        Analyzing Calendars...
      </motion.h2>

      <div className="space-y-2">
        {['Checking your availability', 'Finding optimal times', 'Preparing suggestions'].map((text, i) => (
          <motion.p
            key={text}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.3 }}
            className="text-white/60"
          >
            {text}
          </motion.p>
        ))}
      </div>

      {/* Animated particles */}
      <div className="relative h-32">
        {[...Array(8)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-[#FF6B35] rounded-full"
            animate={{
              x: [0, Math.random() * 200 - 100],
              y: [0, Math.random() * 200 - 100],
              opacity: [0, 1, 0],
            }}
            transition={{
              duration: 2 + Math.random(),
              repeat: Infinity,
              delay: i * 0.2,
            }}
            style={{ left: '50%', top: '50%' }}
          />
        ))}
      </div>
    </motion.div>
  );
}

// Results Screen Component
function ResultsScreen({
  slots,
  guestName,
  guestEmail,
  onNameChange,
  onEmailChange,
  onSelectSlot,
  onGiveMore,
  onStartOver,
}: {
  slots: CommonSlot[];
  guestName: string;
  guestEmail: string;
  onNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onSelectSlot: (slot: CommonSlot) => void;
  onGiveMore: () => void;
  onStartOver: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="w-full max-w-4xl space-y-8"
    >
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-8"
      >
        <h2 className="text-3xl sm:text-4xl font-bold text-white mb-2">
          Found These Times for You
        </h2>
        <p className="text-white/60">Select your preferred time slot</p>
      </motion.div>

      <div className="grid gap-4 sm:grid-cols-3">
        {slots.map((slot, index) => (
          <motion.div
            key={slot.startTime}
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: index * 0.1, type: 'spring' }}
            whileHover={{ scale: 1.05, rotateY: 5 }}
            className="relative group"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-[#FF6B35] to-[#FF8C61] rounded-2xl blur-xl opacity-0 group-hover:opacity-30 transition-opacity" />
            <button
              onClick={() => onSelectSlot(slot)}
              className="relative w-full bg-white/10 hover:bg-white/20 border border-white/20 rounded-2xl p-6 text-left transition-all duration-300"
            >
              <div className="flex items-start gap-3 mb-4">
                <Calendar className="w-6 h-6 text-[#FF6B35] flex-shrink-0 mt-1" />
                <div>
                  <p className="text-white font-semibold text-lg">{slot.dayName}</p>
                  <p className="text-white/60 text-sm">{slot.date}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#FF6B35]" />
                <p className="text-white font-medium">{slot.timeDisplay}</p>
              </div>
              <div className="mt-4 pt-4 border-t border-white/10">
                <span className="text-[#FF6B35] font-medium text-sm group-hover:text-[#FF8C61]">
                  Book This Time →
                </span>
              </div>
            </button>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="flex flex-col sm:flex-row gap-4 justify-center pt-6"
      >
        <Button
          onClick={onGiveMore}
          variant="outline"
          size="lg"
          className="border-white/20 text-white hover:bg-white/10"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Give Me More Options
        </Button>
        <Button
          onClick={onStartOver}
          variant="outline"
          size="lg"
          className="border-white/20 text-white hover:bg-white/10"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Start Over
        </Button>
      </motion.div>
    </motion.div>
  );
}

// Booking Screen Component
function BookingScreen({ slot }: { slot: CommonSlot | null }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="text-center space-y-8"
    >
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
      >
        <Loader2 className="w-16 h-16 text-[#FF6B35] mx-auto" />
      </motion.div>

      <h2 className="text-3xl font-bold text-white">
        Booking Your Meeting...
      </h2>

      {slot && (
        <div className="bg-white/10 border border-white/20 rounded-2xl p-6 max-w-md mx-auto">
          <p className="text-white/80 mb-2">{slot.dayName}</p>
          <p className="text-white font-semibold text-xl">{slot.formatted}</p>
        </div>
      )}
    </motion.div>
  );
}

// Confirmed Screen Component
function ConfirmedScreen({ slot, email, onClose }: { slot: CommonSlot | null; email: string; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      className="text-center space-y-8"
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', duration: 0.6 }}
        className="relative"
      >
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-0 bg-gradient-to-r from-[#FF6B35] to-[#FF8C61] rounded-full blur-3xl opacity-50"
        />
        <div className="relative w-24 h-24 mx-auto bg-gradient-to-br from-[#FF6B35] to-[#FF8C61] rounded-full flex items-center justify-center">
          <Check className="w-12 h-12 text-white" />
        </div>
      </motion.div>

      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="text-4xl font-bold text-white"
      >
        Meeting Booked!
      </motion.h2>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white/10 border border-white/20 rounded-2xl p-8 max-w-md mx-auto space-y-4"
      >
        {slot && (
          <>
            <div className="space-y-2">
              <p className="text-white/60 text-sm">Scheduled for</p>
              <p className="text-white font-semibold text-xl">{slot.dayName}, {slot.date}</p>
              <p className="text-[#FF6B35] font-medium text-lg">{slot.timeDisplay}</p>
            </div>
            <div className="pt-4 border-t border-white/20">
              <p className="text-white/60 text-sm">Calendar invite sent to</p>
              <p className="text-white font-medium">{email}</p>
            </div>
          </>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        <Button
          onClick={onClose}
          size="lg"
          className="bg-white text-[#1A2332] hover:bg-white/90 font-semibold px-8"
        >
          Done
        </Button>
      </motion.div>

      {/* Confetti effect */}
      <div className="absolute inset-0 pointer-events-none">
        {[...Array(50)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 rounded-full"
            style={{
              background: `hsl(${Math.random() * 360}, 70%, 60%)`,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              y: [0, Math.random() * 500 + 500],
              x: [0, (Math.random() - 0.5) * 200],
              opacity: [1, 0],
              rotate: [0, Math.random() * 360],
            }}
            transition={{
              duration: 2 + Math.random() * 2,
              delay: Math.random() * 0.5,
            }}
          />
        ))}
      </div>
    </motion.div>
  );
}

// Error Screen Component
function ErrorScreen({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="text-center space-y-6"
    >
      <div className="text-6xl">⚠️</div>
      <h2 className="text-3xl font-bold text-white">Oops!</h2>
      <p className="text-white/70 max-w-md mx-auto">
        {error || 'Something went wrong. Please try again.'}
      </p>
      <Button
        onClick={onRetry}
        size="lg"
        className="bg-white text-[#1A2332] hover:bg-white/90"
      >
        Try Again
      </Button>
    </motion.div>
  );
}

