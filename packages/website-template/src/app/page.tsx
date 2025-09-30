'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader } from 'lucide-react';

/**
 * Root page - redirects based on setup state or shows booking page
 * If admin exists: show public booking page
 * If no admin: redirect to setup
 */
export default function HomePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [adminExists, setAdminExists] = useState(false);

  useEffect(() => {
    async function checkSetup() {
      try {
        const response = await fetch('/api/admin/status');
        if (response.ok) {
          const data = await response.json() as { exists: boolean };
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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader className="w-8 h-8 animate-spin text-[hsl(var(--sunset-orange))]" />
      </div>
    );
  }

  if (!adminExists) {
    return null; // Will redirect
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-warm-gray-50 to-warm-gray-100">
      <main className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-2xl shadow-xl p-8 border border-warm-gray-200 text-center">
            <h1 className="text-4xl font-bold text-navy mb-4">
              Book a Meeting
            </h1>
            <p className="text-lg text-navy-light mb-8">
              Choose a time that works best for you
            </p>
            <div className="text-navy-light">
              <p className="mb-4">Booking calendar coming soon! 📅</p>
              <p className="text-sm">
                Phase 2 implementation in progress...
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}