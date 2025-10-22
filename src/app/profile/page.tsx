"use client";
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getFunctions, httpsCallable } from "firebase/functions";
import { useAuth, useUser } from "@/firebase";
import { Button } from "@/components/ui/button";
import AuthGuard from "@/components/auth/AuthGuard";
import { signInAnonymously } from 'firebase/auth';
import Link from 'next/link';

function Profile() {
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!isUserLoading && !user) {
      // Don't redirect, allow anonymous sign-in on this page
    }
  }, [user, isUserLoading, router]);

  const handleAnonymousSignIn = () => {
    if (auth) {
      signInAnonymously(auth)
        .then(() => {
          router.push('/');
        })
        .catch((error) => {
          console.error("Anonymous sign-in error:", error);
        });
    }
  };

  const startCheckout = async () => {
    if (!auth.currentUser) {
      console.error("User is not authenticated.");
      return;
    }
    const functions = getFunctions();
    const createCheckout = httpsCallable(functions, "createStripeCheckout");
    try {
      const { data }: any = await createCheckout({
        email: auth.currentUser?.email,
        origin: window.location.origin
      });
      window.location.href = data.url;
    } catch (error) {
      console.error("Error creating Stripe checkout session:", error);
    }
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen text-center bg-gray-900 text-white p-4">
      <div className="max-w-md w-full">
        <h1 className="text-3xl font-bold mb-4 font-headline">Driftly+ Account</h1>
        <p className="mb-8 text-lg text-purple-300">Unlock premium features by upgrading your account.</p>
        
        {user ? (
          <div className="space-y-4">
            <Button onClick={startCheckout} className="w-full bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition-colors">
              Upgrade to Driftly+
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link href="/">Back to Quests</Link>
            </Button>
          </div>
        ) : (
          <div className="rounded-2xl bg-gray-900/50 p-8 shadow-2xl backdrop-blur-lg border border-purple-500/30">
            <h2 className="mb-6 text-xl font-semibold text-white">You are not logged in.</h2>
            <Button
              onClick={handleAnonymousSignIn}
              className="w-full h-12 bg-gradient-to-r from-purple-600 to-indigo-600 text-lg font-bold text-white hover:from-purple-500 hover:to-indigo-500"
            >
              Enter Anonymously
            </Button>
            <p className="mt-6 text-xs text-gray-500">
              By signing in, you are creating a temporary guest account.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}


export default function ProfilePage() {
  // We can't use AuthGuard here anymore as it forces redirection.
  // The component itself now handles the logic for authenticated vs unauthenticated users.
  return <Profile />;
}
