'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CheckCircle2, Copy, ExternalLink } from 'lucide-react';

export function SetupComplete() {
  const [copied, setCopied] = useState(false);
  
  // TODO: Get actual booking URL from env or generate based on admin
  const bookingUrl = typeof window !== 'undefined' ? `${window.location.origin}/` : 'https://your-app.pages.dev/';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(bookingUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleGoToDashboard = () => {
    // TODO: Navigate to admin dashboard
    window.location.href = '/admin';
  };

  return (
    <div className="flex items-center justify-center min-h-screen p-4">
      <div className="w-full max-w-2xl">
        <div className="bg-white rounded-2xl shadow-xl p-12 border border-warm-gray-200 text-center">
          <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-12 h-12 text-green-600" />
          </div>

          <h2 className="text-4xl font-bold text-navy mb-4">
            You&apos;re All Set! 🎉
          </h2>
          <p className="text-lg text-navy-light mb-8">
            Your scheduling page is ready to share with the world.
          </p>

          <div className="bg-warm-gray-50 rounded-xl p-6 mb-8">
            <label className="block text-sm font-medium text-navy mb-3">
              Your Booking Link
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={bookingUrl}
                className="flex-1 px-4 py-3 bg-white border border-warm-gray-300 rounded-lg text-navy-light focus:outline-none focus:ring-2 focus:ring-[hsl(var(--sunset-orange))]"
              />
              <Button
                onClick={handleCopy}
                variant="outline"
                className="whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 mr-2" />
                    Copy
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="space-y-3">
            <Button
              onClick={handleGoToDashboard}
              size="lg"
              className="w-full text-lg py-6 h-auto"
            >
              Go to Dashboard
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="w-full"
              onClick={() => window.open(bookingUrl, '_blank')}
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Preview Booking Page
            </Button>
          </div>

          <div className="mt-8 pt-8 border-t border-warm-gray-200">
            <h3 className="font-semibold text-navy mb-3">What&apos;s Next?</h3>
            <div className="grid md:grid-cols-2 gap-4 text-left">
              <div className="p-4 bg-warm-gray-50 rounded-lg">
                <h4 className="font-medium text-navy mb-1">Share Your Link</h4>
                <p className="text-sm text-navy-light">
                  Add it to your email signature, website, or social media
                </p>
              </div>
              <div className="p-4 bg-warm-gray-50 rounded-lg">
                <h4 className="font-medium text-navy mb-1">Customize Settings</h4>
                <p className="text-sm text-navy-light">
                  Adjust your availability anytime from the dashboard
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
