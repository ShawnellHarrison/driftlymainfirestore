import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function SuccessPage() {
  return (
    <main className="flex flex-col items-center justify-center min-h-screen text-green-400 text-center bg-gray-900 p-4">
      <h1 className="text-4xl font-bold mb-3">✅ Subscription Active!</h1>
      <p className="mb-6">Welcome to Questify+ — premium mode unlocked.</p>
      <Button asChild>
        <Link href="/">Back to Your Quests</Link>
      </Button>
    </main>
  );
}
