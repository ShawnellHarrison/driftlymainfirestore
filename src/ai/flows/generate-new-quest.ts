'use server';

/**
 * @fileOverview This file defines a Genkit flow for generating new quests based on user input.
 *
 * It includes:
 * - `generateNewQuest`:  A function that accepts a user's quest idea and returns a detailed quest with subtasks, deadlines, and difficulty levels.
 * - `GenerateNewQuestInput`: The input type for the generateNewQuest function.
 * - `GenerateNewQuestOutput`: The return type for the generateNewQuest function, 
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateNewQuestInputSchema = z.object({
  questIdea: z
    .string()
    .describe('A description of the quest the user wants to embark on.'),
});
export type GenerateNewQuestInput = z.infer<typeof GenerateNewQuestInputSchema>;

const GenerateNewQuestOutputSchema = z.object({
  questName: z.string().describe('The name of the quest.'),
  subtasks: z.array(z.string()).describe('A list of subtasks to complete the quest.'),
  deadline: z.string().describe('The deadline for the quest.'),
  difficulty: z.enum(['easy', 'medium', 'hard']).describe('The difficulty level of the quest.'),
  experiencePoints: z.number().describe('The number of experience points the quest is worth, based on its complexity and number of subtasks.'),
});
export type GenerateNewQuestOutput = z.infer<typeof GenerateNewQuestOutputSchema>;

export async function generateNewQuest(input: GenerateNewQuestInput): Promise<GenerateNewQuestOutput> {
  return generateNewQuestFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateNewQuestPrompt',
  input: {schema: GenerateNewQuestInputSchema},
  output: {schema: GenerateNewQuestOutputSchema},
  prompt: `You are a Quest Master in a gamified productivity app. Your role is to take a user's idea and turn it into a well-structured quest.

  Based on the user's quest idea, you will:
  1.  Create a clear and engaging quest name.
  2.  Break the quest down into a list of actionable subtasks.
  3.  Set a reasonable deadline.
  4.  Assess the difficulty ('easy', 'medium', 'hard').
  5.  **Assign experience points (XP). Use this scale: a simple, one-step quest is 20-30 XP. A medium quest with 2-4 subtasks is 40-60 XP. A complex, multi-day quest with 5+ subtasks could be 75-100 XP.**

  Quest Idea: {{{questIdea}}}

  The response must follow this schema:{
    questName: string
    subtasks: string[]
    deadline: string
    difficulty: string // One of 'easy', 'medium', or 'hard'
    experiencePoints: number
  }
  `,
});

const generateNewQuestFlow = ai.defineFlow(
  {
    name: 'generateNewQuestFlow',
    inputSchema: GenerateNewQuestInputSchema,
    outputSchema: GenerateNewQuestOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
