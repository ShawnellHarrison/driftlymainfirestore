'use client';
import { useState } from 'react';
import { Sparkles, Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { generateNewQuest } from '@/ai/flows/generate-new-quest';

interface AiQuestGeneratorProps {
  onCreateQuest: (questTitle: string) => void;
}

export default function AiQuestGenerator({ onCreateQuest }: AiQuestGeneratorProps) {
  const [questIdea, setQuestIdea] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (questIdea.trim() && !isGenerating) {
      setIsGenerating(true);
      toast({
        title: 'Generating Quest...',
        description: 'The AI is crafting your new adventure!',
      });
      try {
        const result = await generateNewQuest({ questIdea });
        
        // Combine title and subtasks for the quest details
        const questDetails = `Deadline: ${result.deadline}. Difficulty: ${result.difficulty}. Subtasks: ${result.subtasks.join(', ')}`;
        
        // We can create one primary quest from the result
        onCreateQuest(result.questName);

        toast({
          title: '✨ Quest Generated! ✨',
          description: `"${result.questName}" has been added to your list.`,
        });
        setQuestIdea('');

      } catch (error) {
        console.error('AI Quest Generation Error:', error);
        toast({
          variant: 'destructive',
          title: 'Generation Failed',
          description: 'The AI failed to generate a quest. Please try again.',
        });
      } finally {
        setIsGenerating(false);
      }
    }
  };

  return (
    <div className="p-4 bg-gray-800/50">
       <form onSubmit={handleGenerate}>
        <div className="flex items-center gap-3 bg-gray-900/70 rounded-2xl px-4 py-3 border border-purple-500/50 ring-2 ring-purple-500/20">
          <Wand2 className="w-5 h-5 text-purple-400" />
          <Input 
            type="text" 
            placeholder="Let AI generate a quest for you..."
            className="flex-1 bg-transparent border-0 h-auto p-0 text-base ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0 outline-none text-gray-200 placeholder-gray-500"
            value={questIdea}
            onChange={(e) => setQuestIdea(e.target.value)}
            disabled={isGenerating}
          />
          <Button 
            type="submit"
            size="sm"
            className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg h-auto px-4 py-1.5 hover:from-purple-500 hover:to-indigo-500 transition shrink-0"
            disabled={isGenerating}
            >
            {isGenerating ? 'Generating...' : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Generate
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
