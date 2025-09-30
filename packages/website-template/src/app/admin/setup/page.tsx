'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { WelcomeScreen } from '@/components/setup/welcome-screen';
import { GoogleConnect } from '@/components/setup/google-connect';
import { AvailabilityConfig } from '@/components/setup/availability-config';
import { SetupComplete } from '@/components/setup/setup-complete';

type SetupStep = 'welcome' | 'connect-google' | 'availability' | 'complete';

function SetupFlow() {
  const searchParams = useSearchParams();
  const [currentStep, setCurrentStep] = useState<SetupStep>('welcome');

  // Check URL parameters on mount and update
  useEffect(() => {
    const stepParam = searchParams.get('step');
    const errorParam = searchParams.get('error');

    // Handle OAuth errors
    if (errorParam) {
      console.error('Setup error:', errorParam);
      // Show error on connect-google step
      setCurrentStep('connect-google');
      return;
    }

    // Handle step navigation from OAuth callback
    if (stepParam === 'availability') {
      setCurrentStep('availability');
    } else if (stepParam === 'complete') {
      setCurrentStep('complete');
    }
  }, [searchParams]);

  const handleNext = (step: SetupStep) => {
    setCurrentStep(step);
  };

  const handleSetupComplete = () => {
    setCurrentStep('complete');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-warm-gray-50 to-warm-gray-100">
      {currentStep === 'welcome' && (
        <WelcomeScreen onNext={() => handleNext('connect-google')} />
      )}
      
      {currentStep === 'connect-google' && (
        <GoogleConnect onSuccess={() => handleNext('availability')} />
      )}
      
      {currentStep === 'availability' && (
        <AvailabilityConfig onComplete={handleSetupComplete} />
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
