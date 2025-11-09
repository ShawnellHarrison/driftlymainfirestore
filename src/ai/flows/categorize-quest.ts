'use server';
/**
 * @fileOverview A Genkit flow for categorizing a quest.
 *
 * - categorizeQuest - A function that returns a category for a quest.
 * - CategorizeQuestInput - The input type for the categorizeQuest function.
 * - CategorizeQuestOutput - The return type for the categorizeQuest function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { QuestCategory } from '@/lib/types';

const CategorizeQuestInputSchema = z.object({
  title: z.string().describe('The title of the quest.'),
});
export type CategorizeQuestInput = z.infer<typeof CategorizeQuestInputSchema>;

const CategorizeQuestOutputSchema = z.object({
  category: z.enum(['project', 'writing', 'social', 'learning', 'health', 'personal', 'other']).describe('The category of the quest.'),
});
export type CategorizeQuestOutput = z.infer<
  typeof CategorizeQuestOutputSchema
>;

export async function categorizeQuest(
  input: CategorizeQuestInput
): Promise<CategorizeQuestOutput> {
  return categorizeQuestFlow(input);
}

const prompt = ai.definePrompt({
  name: 'categorizeQuestPrompt',
  input: {schema: CategorizeQuestInputSchema},
  output: {schema: CategorizeQuestOutputSchema},
  prompt: `You are an expert at classifying tasks. Based on the quest title, determine the best category.

The available categories are:
- project: Tasks related to a job or profession. (e.g., "Team meeting")
- personal: Personal goals, hobbies, or routine tasks like errands. (e.g., "Clean kitchen")
- writing: Tasks related to writing, such as a book, screenplay, or blog post. (e.g., "Finish chapter")
- social: Activities involving friends, family, or events. (e.g., "Coffee with Sarah")
- learning: Acquiring a new skill or knowledge.
- health: Related to physical or mental well-being, like exercise or appointments.
- other: Anything that doesn't fit into the other categories.

Quest Title: {{{title}}}
`,
});

const categorizeQuestFlow = ai.defineFlow(
  {
    name: 'categorizeQuestFlow',
    inputSchema: CategorizeQuestInputSchema,
    outputSchema: CategorizeQuestOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
