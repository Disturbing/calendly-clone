'use client';

import { Calendar, Clock, Link as LinkIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface WelcomeScreenProps {
  onNext: () => void;
}

export function WelcomeScreen({ onNext }: WelcomeScreenProps) {
  return (
    <div className="flex items-center justify-center min-h-screen p-4">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-navy mb-4">
            Welcome to Your Scheduling Platform
          </h1>
          <p className="text-xl text-navy-light">
            Set up your calendar in minutes and start sharing your availability with the world.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <div className="bg-white rounded-xl p-6 shadow-sm border border-warm-gray-200">
            <div className="w-12 h-12 rounded-lg bg-sunset-orange/10 flex items-center justify-center mb-4">
              <Calendar className="w-6 h-6 text-[hsl(var(--sunset-orange))]" />
            </div>
            <h3 className="font-semibold text-navy mb-2">Connect Calendar</h3>
            <p className="text-sm text-navy-light">
              Sync with Google Calendar to automatically manage your availability
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-warm-gray-200">
            <div className="w-12 h-12 rounded-lg bg-sunset-orange/10 flex items-center justify-center mb-4">
              <Clock className="w-6 h-6 text-[hsl(var(--sunset-orange))]" />
            </div>
            <h3 className="font-semibold text-navy mb-2">Set Hours</h3>
            <p className="text-sm text-navy-light">
              Configure your weekly availability and preferred meeting durations
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-warm-gray-200">
            <div className="w-12 h-12 rounded-lg bg-sunset-orange/10 flex items-center justify-center mb-4">
              <LinkIcon className="w-6 h-6 text-[hsl(var(--sunset-orange))]" />
            </div>
            <h3 className="font-semibold text-navy mb-2">Share Link</h3>
            <p className="text-sm text-navy-light">
              Get a shareable booking page to share with anyone
            </p>
          </div>
        </div>

        <div className="text-center">
          <Button
            onClick={onNext}
            size="lg"
            className="text-lg px-8 py-6 h-auto shadow-lg hover:shadow-xl transition-shadow"
          >
            Get Started
          </Button>
          <p className="mt-4 text-sm text-navy-light">
            Setup takes about 2 minutes
          </p>
        </div>
      </div>
    </div>
  );
}
