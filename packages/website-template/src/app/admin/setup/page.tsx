'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { WelcomeScreen } from '@/components/setup/welcome-screen';
import { GoogleConnect } from '@/components/setup/google-connect';
import { AvailabilityConfig } from '@/components/setup/availability-config';
import { SetupComplete } from '@/components/setup/setup-complete';
import type { LoadSetupResponse } from '@/app/api/setup/load/route';

type SetupStep = 'welcome' | 'connect-google' | 'availability' | 'complete';

function SetupFlow() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState<SetupStep>('welcome');
  const [isLoading, setIsLoading] = useState(true);
  const [existingConfig, setExistingConfig] = useState<LoadSetupResponse | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Check for existing setup and authentication
  useEffect(() => {
    async function checkExistingSetup() {
      try {
        const response = await fetch('/api/setup/load');
        
        if (response.status === 401) {
          // Not authenticated - check if admin exists
          const statusResponse = await fetch('/api/admin/status');
          const statusData = await statusResponse.json() as { exists: boolean };
          
          if (statusData.exists) {
            // Admin exists but not authenticated - redirect to login
            setAuthError('Please log in to access admin settings');
            setCurrentStep('connect-google');
          } else {
            // No admin exists - proceed with setup
            setCurrentStep('welcome');
          }
          setIsLoading(false);
          return;
        }

        if (response.ok) {
          const data = await response.json() as LoadSetupResponse;
          setExistingConfig(data);
          // If we have existing config, go directly to availability (edit mode)
          setCurrentStep('availability');
        } else {
          // Error loading config but authenticated - proceed to setup
          setCurrentStep('welcome');
        }
      } catch (error) {
        console.error('Failed to check existing setup:', error);
        setCurrentStep('welcome');
      } finally {
        setIsLoading(false);
      }
    }

    const stepParam = searchParams.get('step');
    const errorParam = searchParams.get('error');

    // Handle OAuth errors
    if (errorParam) {
      console.error('Setup error:', errorParam);
      setAuthError(`Setup error: ${errorParam}`);
      setCurrentStep('connect-google');
      setIsLoading(false);
      return;
    }

    // Handle step navigation from OAuth callback
    if (stepParam === 'availability') {
      setCurrentStep('availability');
      setIsLoading(false);
      // Fetch existing config if available
      checkExistingSetup();
      return;
    } else if (stepParam === 'complete') {
      setCurrentStep('complete');
      setIsLoading(false);
      return;
    }

    // Check for existing setup on initial load
    checkExistingSetup();
  }, [searchParams]);

  const handleNext = (step: SetupStep) => {
    setCurrentStep(step);
  };

  const handleSetupComplete = () => {
    // If we're editing existing config, redirect to admin dashboard
    // Otherwise, show the setup complete screen
    if (existingConfig) {
      router.push('/admin');
    } else {
      setCurrentStep('complete');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-warm-gray-50 to-warm-gray-100 flex items-center justify-center">
        <div className="text-navy-light">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-warm-gray-50 to-warm-gray-100">
      {currentStep === 'welcome' && (
        <WelcomeScreen onNext={() => handleNext('connect-google')} />
      )}
      
      {currentStep === 'connect-google' && (
        <GoogleConnect 
          onSuccess={() => handleNext('availability')} 
          errorMessage={authError}
        />
      )}
      
      {currentStep === 'availability' && (
        <AvailabilityConfig 
          onComplete={handleSetupComplete}
          initialData={existingConfig ? {
            weeklyAvailability: existingConfig.weeklyAvailability,
            slotDuration: existingConfig.slotDuration,
            timezone: existingConfig.timezone,
          } : undefined}
        />
      )}
      
      {currentStep === 'complete' && <SetupComplete />}
    </div>
  );
}

export default function SetupPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-warm-gray-50 to-warm-gray-100 flex items-center justify-center">
        <div className="text-navy-light">Loading...</div>
      </div>
    }>
      <SetupFlow />
    </Suspense>
  );
}
