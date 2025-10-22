'use server';
/**
 * @fileOverview A Genkit flow for generating social media post quests.
 *
 * - generateSocialPostQuest - A function that returns a detailed plan for a social media post.
 * - GenerateSocialPostQuestInput - The input type for the function.
 * - GenerateSocialPostQuestOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateSocialPostQuestInputSchema = z.object({
  postIdea: z.string().describe('A simple idea for a social media post.'),
});
export type GenerateSocialPostQuestInput = z.infer<
  typeof GenerateSocialPostQuestInputSchema
>;

const GenerateSocialPostQuestOutputSchema = z.object({
  title: z.string().describe('An engaging title for the social media post.'),
  script: z
    .string()
    .describe('The full script or content for the post/video.'),
  hashtags: z.array(z.string()).describe('A list of relevant hashtags.'),
  socialPlatform: z
    .enum(['TikTok', 'Instagram', 'Twitter', 'YouTube', 'Other'])
    .describe('The suggested social media platform for this post.'),
  socialPostType: z
    .enum(['short-form video', 'image post', 'text post', 'story'])
    .describe('The format of the post (e.g., short-form video).'),
});
export type GenerateSocialPostQuestOutput = z.infer<
  typeof GenerateSocialPostQuestOutputSchema
>;

export async function generateSocialPostQuest(
  input: GenerateSocialPostQuestInput
): Promise<GenerateSocialPostQuestOutput> {
  return generateSocialPostQuestFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateSocialPostQuestPrompt',
  input: {schema: GenerateSocialPostQuestInputSchema},
  output: {schema: GenerateSocialPostQuestOutputSchema},
  prompt: `You are a creative social media manager. Your task is to take a user's simple idea and flesh it out into a full-fledged social media post plan.

  Based on the user's post idea, you will:
  1.  Create a catchy and descriptive title for the quest.
  2.  Write a complete script or the main content for the post. For a video, describe scenes or actions.
  3.  Suggest a list of relevant and trending hashtags.
  4.  Recommend the best social media platform for this content.
  5.  Determine the most suitable post type (e.g., short-form video, image post).

  Post Idea: {{{postIdea}}}
  `,
});

const generateSocialPostQuestFlow = ai.defineFlow(
  {
    name: 'generateSocialPostQuestFlow',
    inputSchema: GenerateSocialPostQuestInputSchema,
    outputSchema: GenerateSocialPostQuestOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

    