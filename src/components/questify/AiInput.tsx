'use client';
import { useState, useRef } from 'react';
import { Sparkles, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface AiInputProps {
  onCreateQuest: (questIdea: string) => void;
}

export default function AiInput({ onCreateQuest }: AiInputProps) {
  const [inputFocused, setInputFocused] = useState(false);
  const [questIdea, setQuestIdea] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (questIdea.trim()) {
      onCreateQuest(questIdea.trim());
      setQuestIdea('');
      inputRef.current?.blur();
    }
  };

  return (
    <div className="p-4 bg-gray-800 border-b border-gray-700">
      <form onSubmit={handleSubmit}>
        <div className={cn(
          `flex items-center gap-3 bg-gray-900 rounded-2xl px-4 py-3 transition-all border`, 
          inputFocused ? 'ring-2 ring-purple-500 border-purple-500' : 'border-gray-700'
        )}>
          <Sparkles className="w-5 h-5 text-purple-400" />
          <Input 
            ref={inputRef}
            type="text" 
            placeholder="Create a new quest..."
            className="flex-1 bg-transparent border-0 h-auto p-0 text-base ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0 outline-none text-gray-200 placeholder-gray-500"
            onFocus={() => setInputFocused(true)}
            onBlur={() => setInputFocused(false)}
            value={questIdea}
            onChange={(e) => setQuestIdea(e.target.value)}
          />
          <Button 
            type="submit"
            size="icon"
            className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-full w-8 h-8 hover:from-purple-500 hover:to-indigo-500 transition shrink-0">
            <Plus className="w-4 h-4" />
          </Button>
        </div>
      </form>
      {inputFocused && (
        <p className="text-xs text-gray-500 mt-2 ml-1">Each quest completed earns XP and brings you closer to the next level! 🎮</p>
      )}
    </div>
  );
}
