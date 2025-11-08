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
  initiateGoogleSignIn,
} from '@/firebase/non-blocking-login';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Loader2, Sparkles } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { doc } from 'firebase/firestore';
import { useFirestore } from '@/firebase/provider';
import { onAuthStateChanged, User } from 'firebase/auth';

const formSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email." }),
  password: z.string().min(6, { message: "Password must be at least 6 characters." }),
});

type FormValues = z.infer<typeof formSchema>;

const GoogleIcon = () => (
  <svg className="w-4 h-4" viewBox="0 0 48 48">
    <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4C12.955 4 4 12.955 4 24s8.955 20 20 20s20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"/>
    <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4C16.318 4 9.656 8.337 6.306 14.691z"/>
    <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.222 0-9.582-3.333-11.227-7.962l-6.522 5.025C9.505 39.556 16.227 44 24 44z"/>
    <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l6.19 5.238C44.591 35.053 48 29.643 48 24c0-1.341-.138-2.65-.389-3.917z"/>
  </svg>
);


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

  const createUserData = (firebaseUser: User) => {
    const userDocRef = doc(firestore, 'users', firebaseUser.uid);
    const initialStats = {
        level: 1,
        xp: 0,
        xpToNext: 100,
        streak: 0,
        todayPoints: 0,
        dailyGoal: 100,
        email: firebaseUser.email,
        username: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'New User',
        id: firebaseUser.uid,
    };
    setDocumentNonBlocking(userDocRef, initialStats, { merge: true });
  }

  useEffect(() => {
    if (!auth) return;

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
          // Check if this is a new user by checking for creation timestamp
          if (firebaseUser.metadata.creationTime === firebaseUser.metadata.lastSignInTime) {
              createUserData(firebaseUser);
              toast({
                  title: "Welcome to Driftly!",
                  description: "Your account has been created successfully."
              });
          }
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
  }, [auth, firestore, toast]);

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
      setIsSubmitting(true);
      initiateAnonymousSignIn(auth);
    }
  };
  
  const handleGoogleSignIn = () => {
    if (auth) {
      setIsSubmitting(true);
      initiateGoogleSignIn(auth);
    }
  }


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
          
          <div className="space-y-4">
            <Button
              onClick={handleGoogleSignIn}
              variant="outline"
              className="w-full h-12 border-gray-600 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <Loader2 className="animate-spin" />
              ) : (
                <>
                  <GoogleIcon />
                  <span>Sign in with Google</span>
                </>
              )}
            </Button>
            
            <div className="my-6 flex items-center">
                <div className="flex-grow border-t border-gray-600"></div>
                <span className="mx-4 flex-shrink text-xs text-gray-500">OR</span>
                <div className="flex-grow border-t border-gray-600"></div>
            </div>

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
    </div>
  );
}
