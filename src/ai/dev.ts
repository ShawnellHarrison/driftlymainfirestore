'use server';
import { config } from 'dotenv';
config();

import '@/ai/flows/suggest-optimal-quest-times.ts';
import '@/ai/flows/provide-personalized-recommendations.ts';
import '@/ai/flows/generate-new-quest.ts';
import '@/ai/flows/transcribe-audio.ts';
import '@/ai/flows/is-food-item.ts';
import '@/ai/flows/categorize-quest.ts';
import '@/ai/flows/generate-social-strategy-quest.ts';
import '@/ai/flows/categorize-writing.ts';
import '@/ai/flows/generate-writing-content.ts';
import '@/ai/flows/add-shared-shopping-item.ts';
import '@/ai/flows/generate-social-post-quest.ts';
