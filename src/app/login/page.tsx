'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { useAuth, useUser } from '@/firebase';
import { 
  initiateAnonymousSignIn,
  initiateEmailSignUp,
  initiateEmailSignIn,
} from '@/firebase/non-blocking-login';
import { updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Loader2, Sparkles } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { doc } from 'firebase/firestore';
import { useFirestore } from '@/firebase/provider';
import { onAuthStateChanged } from 'firebase/auth';

const formSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email." }),
  password: z.string().min(6, { message: "Password must be at least 6 characters." }),
});

type FormValues = z.infer<typeof formSchema>;

export default function LoginPage() {
  const auth = useAuth();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { email: '', password: '' },
  });

  useEffect(() => {
    if (!isUserLoading && user) {
      router.push('/');
    }
  }, [user, isUserLoading, router]);

  useEffect(() => {
    if (!auth) return;

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
        if (firebaseUser && authMode === 'signup') {
            const userDocRef = doc(firestore, 'users', firebaseUser.uid);
            const initialStats = {
                level: 1,
                xp: 0,
                xpToNext: 100,
                streak: 0,
                todayPoints: 0,
                dailyGoal: 100,
                email: firebaseUser.email,
                username: firebaseUser.email?.split('@')[0] || 'New User'
            };
            updateDocumentNonBlocking(userDocRef, initialStats);
            toast({
                title: "Welcome to Driftly!",
                description: "Your account has been created successfully."
            });
        }
        setIsSubmitting(false);
    }, (error) => {
        setIsSubmitting(false);
        toast({
            variant: "destructive",
            title: "Authentication Error",
            description: error.message || "An unknown error occurred.",
        });
    });

    return () => unsubscribe();
  }, [auth, authMode, firestore, toast]);

  const handleAuthAction = (data: FormValues) => {
    if (!auth) return;
    setIsSubmitting(true);
    
    if (authMode === 'signup') {
      initiateEmailSignUp(auth, data.email, data.password);
    } else {
      initiateEmailSignIn(auth, data.email, data.password);
    }
  };

  const handleAnonymousSignIn = () => {
    if (auth) {
      initiateAnonymousSignIn(auth);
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
        <h1 className="mb-4 text-6xl font-bold text-white font-headline">Driftly</h1>
        <p className="mb-8 text-lg text-purple-200">Gamify your life. Stay organized.</p>
        <div className="rounded-3xl bg-gray-900/50 p-8 shadow-2xl backdrop-blur-lg border border-purple-500/30">
          <h2 className="mb-6 text-2xl font-semibold text-white">
            {authMode === 'signup' ? 'Create an Account' : 'Sign In'}
          </h2>
          
          <form onSubmit={form.handleSubmit(handleAuthAction)} className="space-y-6">
            <div className="space-y-4">
                <div className="grid w-full items-center gap-2 text-left">
                <Label htmlFor="email">Email</Label>
                <Input
                    {...form.register('email')}
                    type="email"
                    id="email"
                    placeholder="email@example.com"
                    disabled={isSubmitting}
                />
                {form.formState.errors.email && (
                    <p className="text-sm text-red-400">{form.formState.errors.email.message}</p>
                )}
                </div>
                <div className="grid w-full items-center gap-2 text-left">
                <Label htmlFor="password">Password</Label>
                <Input
                    {...form.register('password')}
                    type="password"
                    id="password"
                    placeholder="••••••••"
                    disabled={isSubmitting}
                />
                {form.formState.errors.password && (
                    <p className="text-sm text-red-400">{form.formState.errors.password.message}</p>
                )}
                </div>
            </div>
            <Button
              type="submit"
              className="w-full h-12 bg-gradient-to-r from-purple-600 to-indigo-600 text-lg font-bold text-white hover:from-purple-500 hover:to-indigo-500"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <Loader2 className="animate-spin" />
              ) : (
                authMode === 'signup' ? 'Sign Up' : 'Sign In'
              )}
            </Button>
          </form>

          <Button
            variant="link"
            className="mt-6 text-purple-300"
            onClick={() => setAuthMode(authMode === 'signin' ? 'signup' : 'signin')}
            disabled={isSubmitting}
          >
            {authMode === 'signin'
              ? "Don't have an account? Sign Up"
              : 'Already have an account? Sign In'}
          </Button>

          <div className="my-6 flex items-center">
              <div className="flex-grow border-t border-gray-600"></div>
              <span className="mx-4 flex-shrink text-xs text-gray-500">OR</span>
              <div className="flex-grow border-t border-gray-600"></div>
          </div>
          
          <Button
            onClick={handleAnonymousSignIn}
            variant="secondary"
            className="w-full"
            disabled={isSubmitting}
          >
            Continue as Guest
          </Button>
        </div>
      </div>
    </div>
  );
}
