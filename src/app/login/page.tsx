'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useAuth, useUser } from '@/firebase';
import { signInAnonymously } from 'firebase/auth';
import { Sparkles } from 'lucide-react';

export default function LoginPage() {
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!isUserLoading && user) {
      router.push('/');
    }
  }, [user, isUserLoading, router]);

  const handleAnonymousSignIn = () => {
    if (auth) {
      signInAnonymously(auth).catch((error) => {
        // We don't need a toast here, just log for debugging
        // if a developer needs to see it.
      });
    }
  };

  if (isUserLoading || user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-purple-900 via-indigo-900 to-blue-900 p-4 text-white">
        <Sparkles className="h-16 w-16 animate-spin text-purple-400" />
        <p className="mt-4 text-lg">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-purple-900 via-indigo-900 to-blue-900 p-4">
      <div className="w-full max-w-sm text-center">
        <h1 className="mb-4 text-5xl font-bold text-white font-headline">Questify</h1>
        <p className="mb-8 text-lg text-purple-200">Gamify your life. Stay organized.</p>
        <div className="rounded-2xl bg-gray-900/50 p-8 shadow-2xl backdrop-blur-lg border border-purple-500/30">
          <h2 className="mb-6 text-2xl font-semibold text-white">Welcome</h2>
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
      </div>
    </div>
  );
}
