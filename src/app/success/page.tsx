'use client';

import React, { useEffect } from 'react';
import { useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import { CheckCircle, PartyPopper } from 'lucide-react';
import Link from 'next/link';
import Confetti from 'react-dom-confetti';

export default function SuccessPage() {
  const { user } = useUser();
  const [isConfettiActive, setIsConfettiActive] = React.useState(false);

  useEffect(() => {
    // Trigger confetti after a short delay
    const timer = setTimeout(() => setIsConfettiActive(true), 500);
    
    // Refresh the user's token to get the new `isPro` claim
    user?.getIdToken(true);

    return () => clearTimeout(timer);
  }, [user]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-green-900 via-gray-900 to-black p-4 text-center">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        <Confetti active={isConfettiActive} config={{
            angle: 90,
            spread: 360,
            startVelocity: 40,
            elementCount: 100,
            decay: 0.9,
        }}/>
      </div>
      
      <PartyPopper className="h-24 w-24 text-yellow-400" />
      <h1 className="mt-8 text-4xl font-bold text-white">Upgrade Successful!</h1>
      <p className="mt-4 max-w-md text-lg text-gray-300">
        Welcome to the Pro plan! You now have access to all premium features, including advanced AI tools.
      </p>
      <Button asChild className="mt-8">
        <Link href="/">Start Your First Pro Quest</Link>
      </Button>
    </div>
  );
}
