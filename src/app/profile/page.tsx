"use client";
import { useRouter } from 'next/navigation';
import { useAuth } from "@/firebase";
import { Button } from "@/components/ui/button";
import AuthGuard from "@/components/auth/AuthGuard";
import Link from 'next/link';
import { loadStripe, type Stripe } from '@stripe/stripe-js';
import { useEffect, useState } from 'react';

// Initialize Stripe outside of the component to avoid re-creating on every render.
const stripePromise = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY 
  ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
  : null;

// The URL for your backend function that creates a Stripe Checkout session.
const createCheckoutUrl = process.env.NEXT_PUBLIC_STRIPE_CHECKOUT_URL;


function Profile() {
  const auth = useAuth();
  const router = useRouter();
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  const startCheckout = async () => {
    if (!auth?.currentUser) {
      console.error("User is not authenticated.");
      // Maybe show a toast to the user.
      return;
    }

    if (!stripePromise || !createCheckoutUrl) {
      console.error("Stripe is not configured. Add NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY and NEXT_PUBLIC_STRIPE_CHECKOUT_URL to your .env file.");
      // You can show a toast here to inform the user.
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
        throw new Error(`Server responded with status: ${response.status}`);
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
        console.error("Stripe redirectToCheckout error:", error.message);
        // Handle error, e.g., show a toast to the user
      }

    } catch (error) {
      console.error("Error creating Stripe checkout session:", error);
      // You might want to show a more user-friendly error message here.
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
          <Button onClick={startCheckout} disabled={isCheckingOut || !stripePromise || !createCheckoutUrl} className="w-full bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition-colors">
            {isCheckingOut ? 'Processing...' : 'Upgrade to Driftly+'}
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href="/">Back to Quests</Link>
          </Button>
          {(!stripePromise || !createCheckoutUrl) && <p className="text-xs text-red-400">Stripe integration is not configured.</p>}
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
