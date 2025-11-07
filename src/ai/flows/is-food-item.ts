'use server';
/**
 * @fileOverview A Genkit flow for determining if a string is a food item.
 *
 * - isFoodItem - A function that returns whether a string is a food item.
 * - IsFoodItemInput - The input type for the isFoodItem function.
 * - IsFoodItemOutput - The return type for the isFoodItem function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const IsFoodItemInputSchema = z.object({
  text: z.string().describe('The text to check.'),
});
export type IsFoodItemInput = z.infer<typeof IsFoodItemInputSchema>;

const IsFoodItemOutputSchema = z.object({
  isFood: z.boolean().describe('Whether or not the text is a food item.'),
});
export type IsFoodItemOutput = z.infer<typeof IsFoodItemOutputSchema>;

export async function isFoodItem(
  input: IsFoodItemInput
): Promise<IsFoodItemOutput> {
  return isFoodItemFlow(input);
}

const prompt = ai.definePrompt({
  name: 'isFoodItemPrompt',
  input: {schema: IsFoodItemInputSchema},
  output: {schema: IsFoodItemOutputSchema},
  prompt: `You are an expert at classifying text. Your task is to determine if the given text refers to a food item, ingredient, or beverage with the intent to purchase it.

Analyze the text for shopping intent. Look for action verbs like "buy," "get," "pick up," or "need."

- If the text is "buy milk", "get eggs", or "need bread", you should classify it as a food item.
- If the text is "I love milk" or "coffee with milk", this is a statement, not a shopping item. Do not classify it as a food item.
- If the text is ambiguous but is a food, like just "milk", classify it as a food item and let the user decide.

Text: {{{text}}}
`,
});

const isFoodItemFlow = ai.defineFlow(
  {
    name: 'isFoodItemFlow',
    inputSchema: IsFoodItemInputSchema,
    outputSchema: IsFoodItemOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
