import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function CancelPage() {
  return (
    <main className="flex flex-col items-center justify-center min-h-screen text-red-400 text-center bg-gray-900 p-4">
      <h1 className="text-4xl font-bold mb-3">❌ Payment Canceled</h1>
      <p className="mb-6">No worries — you can upgrade again anytime from your profile.</p>
      <Button asChild variant="secondary">
        <Link href="/profile">Back to Profile</Link>
      </Button>
    </main>
  );
}
