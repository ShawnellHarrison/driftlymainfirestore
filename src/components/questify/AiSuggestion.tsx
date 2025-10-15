'use client';

import { TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AiSuggestionProps {
  onSkip: () => void;
}

export default function AiSuggestion({ onSkip }: AiSuggestionProps) {
  return (
    <div className="mx-4 mt-4 bg-gradient-to-r from-purple-900/50 to-indigo-900/50 border-2 border-purple-500/50 rounded-xl p-3 flex items-start gap-3">
      <TrendingUp className="w-5 h-5 text-purple-400 flex-shrink-0 mt-0.5" />
      <div className="flex-1">
        <p className="text-sm text-gray-200 mb-1 font-headline">🎯 <span className="font-bold text-purple-300">Combo Opportunity!</span></p>
        <p className="text-xs text-gray-400 mb-2 font-body">Complete shopping + 2 tasks for <span className="text-yellow-400 font-bold">+50 bonus XP</span></p>
        <div className="flex gap-2">
          <Button size="sm" className="text-xs h-auto bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-3 py-1 rounded-full hover:from-purple-500 hover:to-indigo-500 transition">
            Accept Challenge
          </Button>
          <Button variant="ghost" size="sm" onClick={onSkip} className="text-xs h-auto text-gray-400 px-3 py-1 hover:text-gray-300 transition">
            Skip
          </Button>
        </div>
      </div>
    </div>
  );
}
