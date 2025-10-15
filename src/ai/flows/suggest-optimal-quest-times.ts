'use server';

/**
 * @fileOverview This file contains the Genkit flow for suggesting optimal quest times.
 *
 * It analyzes the user's existing schedule and daily goals to suggest the best times
 * to schedule new tasks, considering streak maximization and bonus XP opportunities.
 *
 * - suggestOptimalQuestTimes - The main function that triggers the flow.
 * - SuggestOptimalQuestTimesInput - The input type for the suggestOptimalQuestTimes function.
 * - SuggestOptimalQuestTimesOutput - The output type for the suggestOptimalQuestTimes function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestOptimalQuestTimesInputSchema = z.object({
  schedule: z
    .string()
    .describe('The user schedule, including time slots and planned activities.'),
  dailyGoals: z
    .string()
    .describe('The user daily goals, including tasks, points, and deadlines.'),
  streak: z.number().describe('The current streak of the user.'),
  bonusXPOpportunities: z
    .string()
    .describe('The bonus XP opportunities available to the user.'),
});
export type SuggestOptimalQuestTimesInput = z.infer<
  typeof SuggestOptimalQuestTimesInputSchema
>;

const SuggestOptimalQuestTimesOutputSchema = z.object({
  suggestedTimes: z
    .string()
    .describe(
      'The AI suggested times to schedule new tasks considering the provided schedule, goals, streak, and bonus XP opportunities.'
    ),
  reasoning: z
    .string()
    .describe(
      'The AI reasoning behind the suggested times, including factors like streak maximization and bonus XP.'
    ),
});
export type SuggestOptimalQuestTimesOutput = z.infer<
  typeof SuggestOptimalQuestTimesOutputSchema
>;

export async function suggestOptimalQuestTimes(
  input: SuggestOptimalQuestTimesInput
): Promise<SuggestOptimalQuestTimesOutput> {
  return suggestOptimalQuestTimesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestOptimalQuestTimesPrompt',
  input: {schema: SuggestOptimalQuestTimesInputSchema},
  output: {schema: SuggestOptimalQuestTimesOutputSchema},
  prompt: `You are an AI assistant designed to analyze a user\'s schedule and goals and suggest the best times to schedule new tasks.

Analyze the user\'s current schedule:
{{schedule}}

Consider the user\'s daily goals:
{{dailyGoals}}

Also consider the user\'s current streak:
{{streak}}

Take into account any bonus XP opportunities:
{{bonusXPOpportunities}}

Suggest optimal times to schedule new tasks:

Reasoning for these suggestions:`,
});

const suggestOptimalQuestTimesFlow = ai.defineFlow(
  {
    name: 'suggestOptimalQuestTimesFlow',
    inputSchema: SuggestOptimalQuestTimesInputSchema,
    outputSchema: SuggestOptimalQuestTimesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);