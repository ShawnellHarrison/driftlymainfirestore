'use client';

import { TrendingUp, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { providePersonalizedRecommendations } from '@/ai/flows/provide-personalized-recommendations';
import { useEffect, useState } from 'react';
import { type Quest, type PlayerStats } from '@/lib/types';

interface AiSuggestionProps {
  quests: Quest[];
  playerStats: PlayerStats;
}

export default function AiSuggestion({ quests, playerStats }: AiSuggestionProps) {
  const [recommendation, setRecommendation] = useState('');
  const [reasoning, setReasoning] = useState('');
  const [loading, setLoading] = useState(true);
  const [skipped, setSkipped] = useState(false);

  useEffect(() => {
    const getRecommendation = async () => {
      setLoading(true);
      try {
        const questSummary = quests
          .map(q => `${q.title} (Completed: ${q.completed})`)
          .join(', ');
        
        const result = await providePersonalizedRecommendations({
          pastActivity: `Current Level: ${playerStats.level}, XP: ${playerStats.xp}/${playerStats.xpToNext}. Quests: ${questSummary}`,
          preferences: 'User wants to stay productive and level up.',
          goals: `User wants to complete their daily goal of ${playerStats.dailyGoal} points. They have ${playerStats.todayPoints} so far.`,
        });

        if (result.recommendations.length > 0) {
          setRecommendation(result.recommendations[0]);
          setReasoning(result.reasoning);
        }
      } catch (error) {
        console.error("Failed to get personalized recommendations:", error);
        // Fallback to a generic suggestion if the AI fails
        setRecommendation("Complete a quest to earn XP!");
        setReasoning("Completing quests is the best way to level up and stay productive.");
      } finally {
        setLoading(false);
      }
    };

    getRecommendation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty dependency array ensures this runs only once

  if (loading || skipped || !recommendation) {
    return null; // Or a loading skeleton
  }

  return (
    <div className="mx-4 mt-4 bg-gradient-to-r from-purple-900/50 to-indigo-900/50 border-2 border-purple-500/50 rounded-xl p-3 flex items-start gap-3">
      <Sparkles className="w-5 h-5 text-purple-400 flex-shrink-0 mt-0.5" />
      <div className="flex-1">
        <p className="text-sm text-gray-200 mb-1 font-headline">🎯 <span className="font-bold text-purple-300">AI Suggestion</span></p>
        <p className="text-sm text-gray-300 mb-1 font-body">{recommendation}</p>
        <p className="text-xs text-gray-400 mb-2 font-body">{reasoning}</p>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={() => setSkipped(true)} className="text-xs h-auto text-gray-400 px-3 py-1 hover:text-gray-300 transition">
            Dismiss
          </Button>
        </div>
      </div>
    </div>
  );
}
