"use client";
import { getFunctions, httpsCallable } from "firebase/functions";
import { useAuth } from "@/firebase";
import { Button } from "@/components/ui/button";
import AuthGuard from "@/components/auth/AuthGuard";

function Profile() {
  const auth = useAuth();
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
      <h1 className="text-3xl font-bold mb-4 font-headline">Questify+ Account</h1>
      <p className="mb-8 text-lg text-purple-300">Unlock premium features by upgrading your account.</p>
      <Button onClick={startCheckout} className="bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition-colors">
        Upgrade to Questify+
      </Button>
    </main>
  );
}


export default function ProfilePage() {
  return (
    <AuthGuard>
      <Profile />
    </AuthGuard>
  )
}
