'use server';
/**
 * @fileOverview A Genkit flow for adding an item to a shared shopping list.
 *
 * This flow uses the Firebase Admin SDK to bypass security rules for a controlled,
 * anonymous write operation. This is critical for allowing non-authenticated users
 * to contribute to a specific, shared list without opening up security vulnerabilities.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { getFirestore } from 'firebase-admin/firestore';
import { initializeApp, getApps, cert } from 'firebase-admin/app';

const AddSharedShoppingItemInputSchema = z.object({
  questId: z.string().describe('The ID of the shared shopping list quest.'),
  itemName: z.string().describe('The name of the item to add to the list.'),
  userId: z.string().describe('The ID of the user who owns the quest.'),
});
export type AddSharedShoppingItemInput = z.infer<typeof AddSharedShoppingItemInputSchema>;

export async function addSharedShoppingItem(
  input: AddSharedShoppingItemInput
): Promise<void> {
  return addSharedShoppingItemFlow(input);
}

// Initialize Firebase Admin SDK
// This must only run on the server.
if (getApps().length === 0) {
  initializeApp({
    credential: cert(JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS!)),
  });
}

const addSharedShoppingItemFlow = ai.defineFlow(
  {
    name: 'addSharedShoppingItemFlow',
    inputSchema: AddSharedShoppingItemInputSchema,
    outputSchema: z.void(),
  },
  async ({ questId, itemName, userId }) => {
    const db = getFirestore();

    const questRef = db.collection('users').doc(userId).collection('quests').doc(questId);
    
    const docSnap = await questRef.get();
    if (!docSnap.exists) {
        throw new Error('Quest not found.');
    }

    const questData = docSnap.data();
    if (!questData?.shared) {
        throw new Error('This shopping list is not shared.');
    }

    // Atomically add a new item to the "shoppingList" array field.
    await questRef.update({
      shoppingList: admin.firestore.FieldValue.arrayUnion({ name: itemName, completed: false })
    });
  }
);
