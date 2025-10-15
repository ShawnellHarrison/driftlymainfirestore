'use server';
/**
 * @fileOverview An AI agent that provides personalized quest recommendations.
 *
 * - providePersonalizedRecommendations - A function that returns personalized quest recommendations.
 * - PersonalizedRecommendationsInput - The input type for the providePersonalizedRecommendations function.
 * - PersonalizedRecommendationsOutput - The return type for the providePersonalizedRecommendations function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const PersonalizedRecommendationsInputSchema = z.object({
  pastActivity: z
    .string()
    .describe('A summary of the user\'s past activity and quest history.'),
  preferences: z
    .string()
    .describe('A description of the user\'s quest preferences and interests.'),
  goals: z.string().describe('A description of the user\'s goals in the app.'),
});
export type PersonalizedRecommendationsInput = z.infer<
  typeof PersonalizedRecommendationsInputSchema
>;

const PersonalizedRecommendationsOutputSchema = z.object({
  recommendations: z
    .array(z.string())
    .describe('A list of personalized quest recommendations.'),
  reasoning: z
    .string()
    .describe('The AI\'s reasoning for the recommendations.'),
});
export type PersonalizedRecommendationsOutput = z.infer<
  typeof PersonalizedRecommendationsOutputSchema
>;

export async function providePersonalizedRecommendations(
  input: PersonalizedRecommendationsInput
): Promise<PersonalizedRecommendationsOutput> {
  return providePersonalizedRecommendationsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'personalizedRecommendationsPrompt',
  input: {schema: PersonalizedRecommendationsInputSchema},
  output: {schema: PersonalizedRecommendationsOutputSchema},
  prompt: `You are an AI quest recommendation agent. You will receive information about the user's past activity, preferences, and goals, and you will provide a list of personalized quest recommendations, and explain your reasoning.

Past Activity: {{{pastActivity}}}
Preferences: {{{preferences}}}
Goals: {{{goals}}}

Provide at least 3 quest recommendations.
`,
});

const providePersonalizedRecommendationsFlow = ai.defineFlow(
  {
    name: 'providePersonalizedRecommendationsFlow',
    inputSchema: PersonalizedRecommendationsInputSchema,
    outputSchema: PersonalizedRecommendationsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
