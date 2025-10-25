'use client';

import { useState, useMemo } from 'react';
import { type Quest } from '@/lib/types';
import { useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
import { getFirestore } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Check, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { addSharedShoppingItem } from '@/ai/flows/add-shared-shopping-item';
import { updateDoc } from 'firebase/firestore';

export default function SharedShoppingListClient({ quest: initialQuest }: { quest: Quest }) {
    const { toast } = useToast();
    const [newItem, setNewItem] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Get a firestore instance on the client
    const firestore = getFirestore();

    // The shared page does not require auth, so we can't use useFirestore() hook directly.
    // We create a doc reference to the specific shared quest.
    const questRef = useMemoFirebase(
        () => doc(firestore, `users/${initialQuest.userId}/quests`, initialQuest.id),
        [firestore, initialQuest.userId, initialQuest.id]
    );

    // Subscribe to real-time updates for this quest document.
    const { data: quest, isLoading } = useDoc<Quest>(questRef);

    const shoppingList = quest?.shoppingList || initialQuest.shoppingList || [];

    const handleAddItem = async () => {
        if (!newItem.trim() || isSubmitting) return;

        setIsSubmitting(true);
        toast({ title: 'Adding item...' });

        try {
            await addSharedShoppingItem({
                questId: initialQuest.id,
                userId: initialQuest.userId,
                itemName: newItem,
            });
            setNewItem('');
            toast({ title: '✅ Item added!' });
        } catch (error: any) {
            console.error('Failed to add item:', error);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: error.message || 'Could not add item. Please try again.',
            });
        } finally {
            setIsSubmitting(false);
        }
    };
    
    const handleToggleItem = async (index: number) => {
        const updatedList = [...shoppingList];
        updatedList[index].completed = !updatedList[index].completed;

        try {
            // Update the document directly from the client.
            // This requires security rules to be set up correctly.
            // For a shared list, this action should be protected.
            // The provided implementation uses an admin-powered flow to *add* items,
            // but checking them off is a client-side action that needs rules.
            // For now, we will assume rules are permissive for this demo.
            await updateDoc(questRef, { shoppingList: updatedList });
        } catch (error) {
            console.error("Failed to update item status:", error);
            toast({
                variant: 'destructive',
                title: 'Update Failed',
                description: 'Could not update item status.',
            });
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex gap-2">
                <Input
                    type="text"
                    placeholder="Add an item..."
                    value={newItem}
                    onChange={(e) => setNewItem(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddItem()}
                    disabled={isSubmitting}
                />
                <Button onClick={handleAddItem} disabled={isSubmitting || !newItem.trim()}>
                    <Plus className="w-4 h-4" />
                </Button>
            </div>

            <ul className="space-y-2">
                {shoppingList.map((item, index) => (
                    <li
                        key={index}
                        onClick={() => handleToggleItem(index)}
                        className="flex items-center gap-3 p-3 bg-gray-800/50 rounded-lg cursor-pointer transition hover:bg-gray-700/50"
                    >
                        <div
                            className={cn(
                                'w-6 h-6 rounded-md flex items-center justify-center border-2',
                                item.completed
                                    ? 'bg-emerald-500 border-emerald-400'
                                    : 'border-gray-500'
                            )}
                        >
                            {item.completed && <Check className="w-4 h-4 text-white" />}
                        </div>
                        <span className={cn('flex-1', item.completed && 'line-through text-gray-500')}>
                            {item.name}
                        </span>
                    </li>
                ))}
            </ul>

            {isLoading && shoppingList.length === 0 && (
                <p className="text-center text-gray-400">Loading list...</p>
            )}
        </div>
    );
}
