"use client";
import { useRouter } from 'next/navigation';
import { useAuth } from "@/firebase";
import { Button } from "@/components/ui/button";
import AuthGuard from "@/components/auth/AuthGuard";
import Link from 'next/link';

function Profile() {
  const auth = useAuth();
  const router = useRouter();

  const startCheckout = async () => {
    if (!auth?.currentUser) {
      console.error("User is not authenticated.");
      // Maybe show a toast to the user.
      return;
    }

    try {
      const idToken = await auth.currentUser.getIdToken();

      const response = await fetch('https://stripe-687803732573.us-central1.run.app/createStripeCheckout', {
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

      const { url } = await response.json();
      
      // Redirect to Stripe Checkout
      window.location.href = url;

    } catch (error) {
      console.error("Error creating Stripe checkout session:", error);
      // You might want to show a more user-friendly error message here.
    }
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen text-center bg-gray-900 text-white p-4">
      <div className="max-w-md w-full">
        <h1 className="text-3xl font-bold mb-4 font-headline">Driftly+ Account</h1>
        <p className="mb-8 text-lg text-purple-300">Unlock premium features by upgrading your account.</p>
        
        <div className="space-y-4">
          <Button onClick={startCheckout} className="w-full bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition-colors">
            Upgrade to Driftly+
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href="/">Back to Quests</Link>
          </Button>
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
