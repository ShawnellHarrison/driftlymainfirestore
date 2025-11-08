'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase';
import { useSubscription } from '@/hooks/use-subscription';
import AuthGuard from '@/components/auth/AuthGuard';
import { Button } from '@/components/ui/button';
import { Loader2, Star, ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';

function ProfilePage() {
  const { user, isUserLoading } = useUser();
  const { isPro, isLoading: isSubscriptionLoading } = useSubscription();
  const [isRedirecting, setIsRedirecting] = useState(false);
  const router = useRouter();
  const { toast } = useToast();
  const [clientLoaded, setClientLoaded] = useState(false);

  useEffect(() => {
    setClientLoaded(true);
  }, []);

  const handleUpgrade = async () => {
    if (!user) return;
    setIsRedirecting(true);
    try {
      const res = await fetch('/api/create-stripe-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid: user.uid, email: user.email }),
      });
      const { url, error } = await res.json();
      if (error) throw new Error(error);
      if (url) {
        router.push(url);
      }
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'Could not redirect to checkout.',
      });
      setIsRedirecting(false);
    }
  };

  const handleManageBilling = async () => {
     if (!user) return;
    setIsRedirecting(true);
    try {
      const res = await fetch('/api/create-customer-portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid: user.uid }),
      });
      const { url, error } = await res.json();
      if (error) throw new Error(error);
      if (url) {
        router.push(url);
      }
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'Could not open billing portal.',
      });
      setIsRedirecting(false);
    }
  }


  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-indigo-900 to-blue-900 p-4 font-body">
      <div className="max-w-md mx-auto bg-gradient-to-b from-gray-900 to-gray-800 rounded-3xl shadow-2xl overflow-hidden border-2 border-purple-500/30">
        <header className="p-4 flex items-center gap-4 border-b border-gray-700">
          <Button onClick={() => router.back()} variant="ghost" size="icon" className="text-gray-300 hover:bg-gray-700">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-xl font-bold text-white font-headline">
            Profile & Subscription
          </h1>
        </header>

        <div className="p-6 space-y-6">
          <div className="text-center">
            <p className="text-gray-400">Signed in as</p>
            {clientLoaded && !isUserLoading ? (
                <p className="font-semibold text-lg text-white">{user?.email || `Guest User (${user?.uid.substring(0, 6)}...`})</p>
            ) : (
                <div className="h-7 w-32 bg-gray-700 rounded-md animate-pulse mx-auto mt-1"></div>
            )}
          </div>

          <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700 text-center">
            <h2 className="text-lg font-semibold text-white mb-2">Subscription Status</h2>
            {isSubscriptionLoading ? (
              <Loader2 className="w-8 h-8 animate-spin text-purple-400 mx-auto" />
            ) : isPro ? (
              <div className="space-y-4">
                <p className="text-2xl font-bold text-yellow-400 flex items-center justify-center gap-2">
                  <Star className="w-6 h-6 fill-current" /> Pro Member
                </p>
                <p className="text-gray-400">You have access to all premium features!</p>
                <Button onClick={handleManageBilling} disabled={isRedirecting} className="w-full">
                  {isRedirecting ? <Loader2 className="animate-spin" /> : 'Manage Billing'}
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                 <p className="text-2xl font-bold text-gray-400">
                  Free Member
                </p>
                 <p className="text-gray-400">Start a free trial to unlock AI-powered writing tools and more.</p>
                <Button onClick={handleUpgrade} disabled={isRedirecting} className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500">
                  {isRedirecting ? <Loader2 className="animate-spin" /> : 'Start 10-Day Free Trial'}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Profile() {
    return (
        <AuthGuard>
            <ProfilePage />
        </AuthGuard>
    )
}
