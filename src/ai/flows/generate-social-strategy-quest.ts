'use server';
/**
 * @fileOverview A Genkit flow for generating social media strategy quests.
 *
 * - generateSocialStrategyQuest - A function that returns a detailed plan for a social media campaign.
 * - GenerateSocialStrategyQuestInput - The input type for the function.
 * - GenerateSocialStrategyQuestOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateSocialStrategyQuestInputSchema = z.object({
  strategyIdea: z.string().describe('A simple idea for a social media campaign or strategy.'),
  duration: z.string().optional().describe('An optional duration for the campaign (e.g., "2 weeks", "1 month").'),
});
export type GenerateSocialStrategyQuestInput = z.infer<
  typeof GenerateSocialStrategyQuestInputSchema
>;

const GenerateSocialStrategyQuestOutputSchema = z.object({
  campaignTitle: z.string().describe('An engaging title for the social media campaign quest.'),
  contentPillars: z.array(z.string()).describe('A list of 3-5 core content pillars or themes for the strategy.'),
  postIdeas: z.array(z.string()).describe('A list of specific post ideas corresponding to the content pillars.'),
  postingSchedule: z.string().describe('A suggested posting schedule (e.g., "Mon, Wed, Fri for 2 weeks").'),
  hashtags: z.array(z.string()).describe('A list of relevant, strategic hashtags for the overall campaign.'),
});
export type GenerateSocialStrategyQuestOutput = z.infer<
  typeof GenerateSocialStrategyQuestOutputSchema
>;

export async function generateSocialStrategyQuest(
  input: GenerateSocialStrategyQuestInput
): Promise<GenerateSocialStrategyQuestOutput> {
  return generateSocialStrategyQuestFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateSocialStrategyQuestPrompt',
  input: {schema: GenerateSocialStrategyQuestInputSchema},
  output: {schema: GenerateSocialStrategyQuestOutputSchema},
  prompt: `You are a creative social media strategist. Your task is to take a user's simple idea and flesh it out into a full-fledged social media campaign plan.

  Based on the user's strategy idea, you will:
  1.  Create a catchy and descriptive title for the campaign/quest.
  2.  Define 3-5 core content pillars (themes).
  3.  Generate a list of specific post ideas that align with those pillars.
  4.  Suggest a simple posting schedule.
  5.  Provide a list of strategic hashtags that can be used across the campaign.
  6.  **Crucially, if a duration is specified, adapt the number of post ideas and the posting schedule to match that timeframe.**

  Strategy Idea: {{{strategyIdea}}}
  {{#if duration}}
  Campaign Duration: {{{duration}}}
  {{/if}}
  `,
});

const generateSocialStrategyQuestFlow = ai.defineFlow(
  {
    name: 'generateSocialStrategyQuestFlow',
    inputSchema: GenerateSocialStrategyQuestInputSchema,
    outputSchema: GenerateSocialStrategyQuestOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
