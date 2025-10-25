import { getFirestore, doc, getDoc, DocumentData } from 'firebase/firestore';
import { getApps, initializeApp, cert } from 'firebase-admin/app';
import { getFirestore as getAdminFirestore } from 'firebase-admin/firestore';
import { type Quest } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Check, ShoppingCart } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import SharedShoppingListClient from './SharedShoppingListClient';


async function getQuest(questId: string): Promise<Quest | null> {
    // This function runs on the server.
    // We use the Firebase Admin SDK to bypass security rules and fetch the quest data.
    if (getApps().length === 0) {
        initializeApp({
            credential: cert(JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS!))
        });
    }
    const adminDb = getAdminFirestore();

    // We need to find the user who owns this quest.
    // This is a simplified approach. A real app might have a separate top-level collection for shared quests.
    const questsRef = adminDb.collectionGroup('quests').where('id', '==', questId).limit(1);
    const questSnapshot = await questsRef.get();

    if (questSnapshot.empty) {
        return null;
    }

    const questDoc = questSnapshot.docs[0];
    const quest = questDoc.data() as Quest;
    
    // Security Check: Only return the quest if it's explicitly shared.
    if (!quest.shared) {
        return null;
    }

    return { ...quest, id: questDoc.id };
}

export default async function SharePage({ params }: { params: { questId: string } }) {
    const quest = await getQuest(params.questId);

    if (!quest) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 text-white p-4 text-center">
                <h1 className="text-3xl font-bold">List Not Found</h1>
                <p className="text-gray-400">This shopping list could not be found or is not shared.</p>
                 <Button asChild variant="link" className="mt-4">
                    <Link href="/">Go to Driftly</Link>
                </Button>
            </div>
        );
    }
  
    return (
        <div className="min-h-screen bg-gradient-to-br from-purple-900 via-indigo-900 to-blue-900 p-4 font-body">
            <div className="max-w-md mx-auto bg-gradient-to-b from-gray-900 to-gray-800 rounded-3xl shadow-2xl overflow-hidden border-2 border-emerald-500/30">
                <header className="p-6 bg-gradient-to-r from-emerald-600 to-teal-600 text-white">
                     <div className="flex items-center gap-3 mb-2">
                        <ShoppingCart className="w-6 h-6"/>
                        <h1 className="text-2xl font-bold font-headline">{quest.title}</h1>
                     </div>
                     <p className="text-teal-200">A shared shopping list from Driftly.</p>
                </header>

                <div className="p-4">
                    <SharedShoppingListClient quest={quest} />
                </div>
                 <footer className="p-4 bg-gray-900/50 border-t border-gray-700 text-center">
                    <Button asChild variant="link">
                        <Link href="/">Create your own lists with Driftly &rarr;</Link>
                    </Button>
                </footer>
            </div>
        </div>
    );
}
