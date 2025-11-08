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
});
export type GenerateSocialStrategyQuestInput = z.infer<
  typeof GenerateSocialStrategyQuestInputSchema
>;

const GenerateSocialStrategyQuestOutputSchema = z.object({
  campaignTitle: z.string().describe('An engaging title for the social media campaign quest.'),
  contentPillars: z.array(z.string()).describe('A list of 3-5 core content pillars or themes for the strategy.'),
  postIdeas: z.array(z.string()).describe('A list of specific post ideas corresponding to the content pillars.'),
  postingSchedule: z.string().describe('A suggested posting schedule (e.g., "Mon, Wed, Fri").'),
  hashtags: z.array(z.string()).describe('A list of relevant, strategic hashtags for the overall campaign.'),
  experiencePoints: z.number().describe('The number of experience points the quest is worth. Should be between 50 and 75.'),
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
  4.  Suggest a simple posting schedule for the week.
  5.  Provide a list of strategic hashtags that can be used across the campaign.
  6.  Assign experience points (XP) for this strategy quest. Set it to a value between 50 and 75, as this is a planning-heavy task.

  Strategy Idea: {{{strategyIdea}}}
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
