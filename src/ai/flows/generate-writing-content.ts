'use server';
/**
 * @fileOverview A Genkit flow for generating writing content.
 *
 * - generateWritingContent - A function that continues writing based on a prompt.
 * - GenerateWritingContentInput - The input type for the function.
 * - GenerateWritingContentOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateWritingContentInputSchema = z.object({
  prompt: z.string().describe('The existing text to continue from.'),
});
export type GenerateWritingContentInput = z.infer<typeof GenerateWritingContentInputSchema>;

const GenerateWritingContentOutputSchema = z.object({
  generatedContent: z.string().describe('The newly generated content.'),
});
export type GenerateWritingContentOutput = z.infer<
  typeof GenerateWritingContentOutputSchema
>;

export async function generateWritingContent(
  input: GenerateWritingContentInput
): Promise<GenerateWritingContentOutput> {
  return generateWritingContentFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateWritingContentPrompt',
  input: {schema: GenerateWritingContentInputSchema},
  output: {schema: GenerateWritingContentOutputSchema},
  prompt: `You are an expert creative writer. Continue the story or idea from the provided text in a consistent style and tone.

Here is the text so far:
---
{{{prompt}}}
---
`,
});

const generateWritingContentFlow = ai.defineFlow(
  {
    name: 'generateWritingContentFlow',
    inputSchema: GenerateWritingContentInputSchema,
    outputSchema: GenerateWritingContentOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
