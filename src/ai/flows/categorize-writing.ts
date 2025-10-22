'use server';
/**
 * @fileOverview A Genkit flow for categorizing a piece of writing.
 *
 * - categorizeWriting - A function that returns a category for a writing entry.
 * - CategorizeWritingInput - The input type for the function.
 * - CategorizeWritingOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const CategorizeWritingInputSchema = z.object({
  content: z.string().describe('The text content to categorize.'),
});
export type CategorizeWritingInput = z.infer<typeof CategorizeWritingInputSchema>;

const CategorizeWritingOutputSchema = z.object({
  category: z.enum(['Chapter', 'Screenplay', 'Idea']).describe('The category of the writing.'),
});
export type CategorizeWritingOutput = z.infer<
  typeof CategorizeWritingOutputSchema
>;

export async function categorizeWriting(
  input: CategorizeWritingInput
): Promise<CategorizeWritingOutput> {
  return categorizeWritingFlow(input);
}

const prompt = ai.definePrompt({
  name: 'categorizeWritingPrompt',
  input: {schema: CategorizeWritingInputSchema},
  output: {schema: CategorizeWritingOutputSchema},
  prompt: `You are an expert at classifying written content. Based on the text provided, determine if it is a book Chapter, a Screenplay, or a general Idea.

- "Chapter": Content that reads like a narrative part of a larger story.
- "Screenplay": Content formatted with scene headings (e.g., INT. ROOM - DAY), character names in caps, and dialogue.
- "Idea": A brief note, a concept, a single thought, or anything that doesn't fit the other two.

Content: {{{content}}}
`,
});

const categorizeWritingFlow = ai.defineFlow(
  {
    name: 'categorizeWritingFlow',
    inputSchema: CategorizeWritingInputSchema,
    outputSchema: CategorizeWritingOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
