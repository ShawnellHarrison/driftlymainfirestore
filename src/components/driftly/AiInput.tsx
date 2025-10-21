'use client';
import { useState, useRef } from 'react';
import { Sparkles, Plus, Mic, Wand2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { transcribeAudio } from '@/ai/flows/transcribe-audio';
import { generateNewQuest, type GenerateNewQuestOutput } from '@/ai/flows/generate-new-quest';
import { isFoodItem } from '@/ai/flows/is-food-item';
import { categorizeQuest } from '@/ai/flows/categorize-quest';
import { QuestCategory, QuestType } from '@/lib/types';

interface AiInputProps {
  onCreateQuest: (questIdea: string, audioDataUri?: string, aiResult?: GenerateNewQuestOutput, typeOverride?: QuestType, category?: QuestCategory) => void;
}

export default function AiInput({ onCreateQuest }: AiInputProps) {
  const [inputFocused, setInputFocused] = useState(false);
  const [questIdea, setQuestIdea] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isProcessingSimple, setIsProcessingSimple] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleSimpleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (questIdea.trim() && !isProcessing && !isProcessingSimple) {
        setIsProcessingSimple(true);
        const questText = questIdea.trim();
        
        try {
            const foodCheck = await isFoodItem({ text: questText });
            if (foodCheck.isFood) {
                toast({
                    title: 'Grocery Item Detected',
                    description: `Do you want to add "${questText}" to your shopping list?`,
                    action: (
                        <Button size="sm" onClick={() => {
                            onCreateQuest(questText, undefined, undefined, 'shopping', 'chore');
                            toast({ title: 'Added to Shopping List!' });
                        }}>
                            Add to Shopping List
                        </Button>
                    ),
                });
            } else {
                const { category } = await categorizeQuest({ title: questText });
                onCreateQuest(questText, undefined, undefined, undefined, category);
            }

            setQuestIdea('');
            inputRef.current?.blur();
        } catch (error) {
            console.error('Error creating simple quest:', error);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Could not create quest.',
            });
        } finally {
            setIsProcessingSimple(false);
        }
    }
  };

  const handleAiSubmit = async () => {
    if (questIdea.trim() && !isProcessing && !isProcessingSimple) {
      setIsProcessing(true);
      toast({
        title: 'Generating Quest...',
        description: 'The AI is crafting your new adventure!',
      });
      try {
        const result = await generateNewQuest({ questIdea });
        const { category } = await categorizeQuest({ title: result.questName });
        onCreateQuest(questIdea.trim(), undefined, result, undefined, category);
        setQuestIdea('');
        inputRef.current?.blur();
      } catch (error) {
        console.error('AI Quest Generation Error:', error);
        toast({
          variant: 'destructive',
          title: 'Generation Failed',
          description: 'The AI failed to generate a quest. Please try again.',
        });
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const handleMicClick = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorderRef.current = new MediaRecorder(stream);
        audioChunksRef.current = [];

        mediaRecorderRef.current.ondataavailable = event => {
          audioChunksRef.current.push(event.data);
        };

        mediaRecorderRef.current.onstop = () => {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const reader = new FileReader();
          reader.readAsDataURL(audioBlob);
          reader.onloadend = async () => {
            const base64Audio = reader.result as string;
            setIsProcessing(true);
            toast({ title: 'Transcribing...', description: 'Please wait.' });
            try {
              const { transcription } = await transcribeAudio({ audioDataUri: base64Audio });
              const { category } = await categorizeQuest({ title: transcription });
              onCreateQuest(transcription, base64Audio, undefined, 'voice', category);
              toast({
                title: 'Voice Quest Created!',
                description: `"${transcription}"`,
              });
            } catch (error) {
              console.error('Transcription error:', error);
              toast({
                variant: 'destructive',
                title: 'Transcription Failed',
                description: 'Could not transcribe the audio. Quest created with a default title.',
              });
              onCreateQuest('New Voice Quest', base64Audio, undefined, 'voice', 'other');
            } finally {
              setIsProcessing(false);
            }
          };
          stream.getTracks().forEach(track => track.stop());
        };

        mediaRecorderRef.current.start();
        setIsRecording(true);
        toast({ title: 'Recording...', description: 'Click the mic again to stop.' });
      } catch (error) {
        console.error('Error accessing microphone:', error);
        toast({
          variant: 'destructive',
          title: 'Microphone Error',
          description: 'Could not access the microphone.',
        });
      }
    }
  };

  return (
    <div className="p-4 bg-gray-800 border-b border-gray-700">
      <div className="space-y-3">
        <form onSubmit={handleSimpleSubmit}>
          <div className={cn(
            `flex items-center gap-3 bg-gray-900 rounded-2xl px-4 py-3 transition-all border`, 
            inputFocused ? 'ring-2 ring-purple-500 border-purple-500' : 'border-gray-700'
          )}>
            <Sparkles className="w-5 h-5 text-purple-400" />
            <Input 
              ref={inputRef}
              type="text" 
              placeholder="Create a new quest or ask AI..."
              className="flex-1 bg-transparent border-0 h-auto p-0 text-base ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0 outline-none text-gray-200 placeholder-gray-500"
              onFocus={() => setInputFocused(true)}
              onBlur={() => setInputFocused(false)}
              value={questIdea}
              onChange={(e) => setQuestIdea(e.target.value)}
              disabled={isProcessing || isProcessingSimple}
            />
            <Button 
              type="button"
              size="icon"
              onClick={handleMicClick}
              disabled={isProcessing || isProcessingSimple}
              className={cn(
                "text-white rounded-full w-8 h-8 transition shrink-0",
                isRecording ? "bg-red-600 hover:bg-red-500 animate-pulse" : "bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500"
              )}>
              <Mic className="w-4 h-4" />
            </Button>
            <Button 
              type="submit"
              size="icon"
              disabled={isProcessing || isProcessingSimple || !questIdea.trim()}
              className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-full w-8 h-8 hover:from-purple-500 hover:to-indigo-500 transition shrink-0">
              {isProcessingSimple ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            </Button>
          </div>
        </form>
        
        {inputFocused && questIdea && (
           <Button 
            onClick={handleAiSubmit}
            size="sm"
            className="w-full bg-gradient-to-r from-purple-600/80 to-indigo-600/80 text-white rounded-lg h-auto px-4 py-2 hover:from-purple-500 hover:to-indigo-500 transition shrink-0 border border-purple-500/50"
            disabled={isProcessing || isProcessingSimple || !questIdea.trim()}
            >
            {isProcessing ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating...</>
            ) : (
              <>
                <Wand2 className="w-4 h-4 mr-2" />
                Generate with AI
              </>
            )}
          </Button>
        )}
      </div>
      
      {inputFocused && (
        <p className="text-xs text-gray-500 mt-2 ml-1">Tip: Use AI to break down big ideas into manageable quests! 🎮</p>
      )}
    </div>
  );
}
