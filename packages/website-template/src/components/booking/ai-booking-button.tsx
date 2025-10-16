'use client';

/**
 * AI Booking Button
 * Triggers the futuristic AI booking experience
 */

import { Button } from '@/components/ui/button';
import { Sparkles } from 'lucide-react';

interface AIBookingButtonProps {
  onClick: () => void;
}

export function AIBookingButton({ onClick }: AIBookingButtonProps) {
  return (
    <Button
      onClick={onClick}
      className="relative group bg-gradient-to-r from-[#FF6B35] via-[#FF8C61] to-[#FF6B35] hover:from-[#E85A28] hover:via-[#FF6B35] hover:to-[#E85A28] text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-300 bg-[length:200%_auto]"
      size="lg"
    >
      <Sparkles className="w-5 h-5 mr-2 animate-pulse" />
      <span>AI Schedule Assistant</span>
      <div className="absolute inset-0 rounded-md bg-gradient-to-r from-transparent via-white to-transparent opacity-0 group-hover:opacity-20 blur-sm transition-opacity duration-500 group-hover:animate-[shimmer_2s_infinite]" />
    </Button>
  );
}

