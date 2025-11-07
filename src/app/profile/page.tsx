"use client";
import { useRouter } from 'next/navigation';
import { useAuth } from "@/firebase";
import { Button } from "@/components/ui/button";
import AuthGuard from "@/components/auth/AuthGuard";
import Link from 'next/link';
import { loadStripe, type Stripe } from '@stripe/stripe-js';
import { useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';

// Initialize Stripe outside of the component to avoid re-creating on every render.
const stripePromise = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY 
  ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
  : null;

// The URL for your backend function that creates a Stripe Checkout session.
const createCheckoutUrl = '/api/create-stripe-checkout';


function Profile() {
  const auth = useAuth();
  const router = useRouter();
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const { toast } = useToast();

  const startCheckout = async () => {
    if (!auth?.currentUser) {
      toast({ variant: 'destructive', title: 'Not signed in', description: 'You must be signed in to upgrade.' });
      return;
    }

    if (!stripePromise) {
      toast({ variant: 'destructive', title: 'Stripe Not Configured', description: 'The payment system is not available right now.' });
      return;
    }
    
    setIsCheckingOut(true);

    try {
      const idToken = await auth.currentUser.getIdToken();

      // Call your backend to create the Checkout Session
      const response = await fetch(createCheckoutUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({
          // The origin is used by the backend to create success/cancel URLs
          origin: window.location.origin
        })
      });

      if (!response.ok) {
        const errorBody = await response.json();
        throw new Error(errorBody.error || `Server responded with status: ${response.status}`);
      }

      // The backend should return a session ID
      const { sessionId } = await response.json();
      
      if (!sessionId) {
        throw new Error("Session ID not returned from backend.");
      }
      
      const stripe = await stripePromise;
      if (!stripe) {
        throw new Error("Stripe.js failed to load.");
      }

      // Redirect to Stripe Checkout using the session ID
      const { error } = await stripe.redirectToCheckout({ sessionId });

      if (error) {
         toast({ variant: 'destructive', title: 'Stripe Error', description: error.message });
      }

    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Checkout Error', description: error.message || 'Could not start the checkout process.' });
    } finally {
      setIsCheckingOut(false);
    }
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen text-center bg-gray-900 text-white p-4">
      <div className="max-w-md w-full">
        <h1 className="text-3xl font-bold mb-4 font-headline">Driftly+ Account</h1>
        <p className="mb-8 text-lg text-purple-300">Unlock premium features by upgrading your account.</p>
        
        <div className="space-y-4">
          <Button onClick={startCheckout} disabled={isCheckingOut || !stripePromise} className="w-full bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition-colors">
            {isCheckingOut ? 'Processing...' : 'Upgrade to Driftly+'}
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href="/">Back to Quests</Link>
          </Button>
          {!stripePromise && <p className="text-xs text-red-400">Stripe integration is not configured.</p>}
        </div>
      </div>
    </main>
  );
}


export default function ProfilePage() {
  return (
    <AuthGuard>
      <Profile />
    </AuthGuard>
  );
}
