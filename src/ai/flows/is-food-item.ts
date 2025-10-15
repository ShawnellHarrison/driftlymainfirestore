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
  prompt: `You are an expert at classifying text. Determine if the following text is a food item, ingredient, or beverage.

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
