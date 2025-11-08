'use client';

import { Button } from '@/components/ui/button';
import { XCircle } from 'lucide-react';
import Link from 'next/link';

export default function CancelPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-red-900 via-gray-900 to-black p-4 text-center">
      <XCircle className="h-24 w-24 text-red-500" />
      <h1 className="mt-8 text-4xl font-bold text-white">Payment Canceled</h1>
      <p className="mt-4 max-w-md text-lg text-gray-300">
        Your payment was not completed. You can return to the home page and try again if you'd like.
      </p>
      <Button asChild className="mt-8">
        <Link href="/">Return to Home</Link>
      </Button>
    </div>
  );
}
