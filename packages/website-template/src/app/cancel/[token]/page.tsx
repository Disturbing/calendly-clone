'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Loader } from 'lucide-react';
import { CancelBookingFlow } from '@/components/booking/cancel-booking-flow';
import { BookingLayout } from '@/components/booking/booking-layout';
import type { BookingTokenVerification } from '@/types/booking';

export default function CancelBookingPage() {
  const params = useParams();
  const token = params.token as string;

  const [verification, setVerification] = useState<BookingTokenVerification | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelled, setCancelled] = useState(false);

  useEffect(() => {
    const verifyToken = async () => {
      try {
        const response = await fetch(`/api/bookings/verify-token?token=${token}&action=cancel`);
        const data = await response.json() as BookingTokenVerification;
        setVerification(data);
      } catch (error) {
        console.error('Error verifying token:', error);
        setVerification({ valid: false, error: 'Failed to verify token' });
      } finally {
        setLoading(false);
      }
    };

    verifyToken();
  }, [token]);

  const handleSuccess = () => {
    setCancelled(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#FAFAF9]">
        <div className="text-center">
          <Loader className="w-8 h-8 animate-spin text-[#FF6B35] mx-auto mb-4" />
          <p className="text-[#2D3E50]">Verifying your cancellation link...</p>
        </div>
      </div>
    );
  }

  if (!verification?.valid || !verification.booking) {
    const errorContent = (
      <div className="text-center space-y-4 py-8">
        <div className="text-6xl mb-4">❌</div>
        <h2 className="text-2xl font-bold text-[#1A2332]">Invalid Cancellation Link</h2>
        <p className="text-[#2D3E50]">
          {verification?.error || 'This cancellation link is invalid or has expired.'}
        </p>
        <p className="text-sm text-[#2D3E50]">
          If you need to cancel your booking, please contact the organizer directly.
        </p>
      </div>
    );

    return (
      <BookingLayout
        title="Cancel Booking"
        subtitle="Verification failed"
        leftColumn={errorContent}
        rightColumn={<div></div>}
        singleColumn={true}
      />
    );
  }

  if (cancelled) {
    const successContent = (
      <div className="text-center space-y-4 py-8">
        <div className="text-6xl mb-4">✅</div>
        <h2 className="text-2xl font-bold text-[#1A2332]">Booking Cancelled</h2>
        <p className="text-[#2D3E50]">
          Your booking has been successfully cancelled. All attendees have been notified via email.
        </p>
        <div className="mt-8 p-6 bg-[#F5F5F4] rounded-lg text-left">
          <p className="font-medium text-[#1A2332] mb-3">What happens next?</p>
          <ul className="space-y-2 text-[#2D3E50] text-sm">
            <li className="flex items-start gap-2">
              <span className="text-[#4CAF50] mt-1">✓</span>
              <span>The event has been removed from everyone's calendar</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-[#4CAF50] mt-1">✓</span>
              <span>All participants received a cancellation notification</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-[#4CAF50] mt-1">✓</span>
              <span>You can close this page</span>
            </li>
          </ul>
        </div>
      </div>
    );

    return (
      <BookingLayout
        title="Cancel Booking"
        subtitle="Successfully cancelled"
        leftColumn={successContent}
        rightColumn={<div></div>}
        singleColumn={true}
        footer={<p>Powered by Calendly Clone</p>}
      />
    );
  }

  return (
    <CancelBookingFlow
      booking={verification.booking}
      token={token}
      onSuccess={handleSuccess}
    />
  );
}

