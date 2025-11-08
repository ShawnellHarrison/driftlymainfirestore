'use client';
import { useState, useRef, useEffect } from 'react';
import { Sparkles, Plus, Mic, Wand2, Loader2, X, Image as ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { transcribeAudio } from '@/ai/flows/transcribe-audio';
import { generateNewQuest, type GenerateNewQuestOutput } from '@/ai/flows/generate-new-quest';
import { generateSocialStrategyQuest, type GenerateSocialStrategyQuestOutput } from '@/ai/flows/generate-social-strategy-quest';
import { isFoodItem } from '@/ai/flows/is-food-item';
import { categorizeQuest } from '@/ai/flows/categorize-quest';
import { QuestCategory, QuestType } from '@/lib/types';
import Image from 'next/image';

interface AiInputProps {
  onCreateQuest: (questIdea: string, options: { 
    audioDataUri?: string; 
    imageUrl?: string; 
    aiResult?: GenerateNewQuestOutput;
    socialStrategyResult?: GenerateSocialStrategyQuestOutput;
    typeOverride?: QuestType; 
    category?: QuestCategory; 
  }) => void;
  prefilledQuest?: string;
  setPrefilledQuest?: (value: string) => void;
}

const IMAGE_URL_REGEX = /\b(https?:\/\/\S+\.(?:png|jpe?g|gif|webp))\b/;

export default function AiInput({ onCreateQuest, prefilledQuest, setPrefilledQuest }: AiInputProps) {
  const [inputFocused, setInputFocused] = useState(false);
  const [questIdea, setQuestIdea] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isProcessingSimple, setIsProcessingSimple] = useState(false);
  const [isProcessingSocial, setIsProcessingSocial] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (prefilledQuest && setPrefilledQuest) {
      setQuestIdea(prefilledQuest);
      inputRef.current?.focus();
    }
  }, [prefilledQuest, setPrefilledQuest]);
  
  useEffect(() => {
    const match = questIdea.match(IMAGE_URL_REGEX);
    if (match) {
      setImageUrl(match[0]);
    } else if (imageUrl && !questIdea.includes(imageUrl)) {
      // Clear image if URL is removed from input
      setImageUrl(null);
    }
  }, [questIdea, imageUrl]);

  const resetInput = () => {
    setQuestIdea('');
    setImageUrl(null);
    inputRef.current?.blur();
    setPrefilledQuest?.('');
  };

  const handleSimpleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let questText = questIdea.trim();
    if (!questText && !imageUrl) return;
    
    if (imageUrl) {
      questText = questText.replace(imageUrl, '').trim();
    }
    
    if (!questText) {
      toast({
        variant: 'destructive',
        title: 'Quest title is required',
        description: 'Please enter a title for your quest.',
      });
      return;
    }

    if (!isProcessing && !isProcessingSimple && !isProcessingSocial) {
      setIsProcessingSimple(true);
      
      try {
        let category: QuestCategory = 'personal'; // default
        const prefilledCategoryMatch = questIdea.match(/New (\w+) quest: /);
        if (prefilledCategoryMatch && prefilledCategoryMatch[1]) {
            category = prefilledCategoryMatch[1].toLowerCase() as QuestCategory;
            questText = questText.replace(prefilledCategoryMatch[0], '');
        }

        const foodCheck = await isFoodItem({ text: questText });
        if (foodCheck.isFood) {
          toast({
            title: 'Shopping Item Detected',
            description: `Do you want to add "${questText}" to your shopping list?`,
            action: (
              <Button size="sm" onClick={() => {
                onCreateQuest(questText, { typeOverride: 'shopping', category: 'personal' });
                toast({ title: 'Added to Shopping List!' });
              }}>
                Add to Shopping List
              </Button>
            ),
          });
        } else {
            const { category: detectedCategory } = await categorizeQuest({ title: questText });
            onCreateQuest(questText, { imageUrl: imageUrl || undefined, category: category || detectedCategory });
        }

        resetInput();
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
    if (questIdea.trim() && !isProcessing && !isProcessingSimple && !isProcessingSocial) {
      setIsProcessing(true);
      toast({
        title: 'Generating Quest...',
        description: 'The AI is crafting your new adventure!',
      });
      try {
        const result = await generateNewQuest({ questIdea });
        const { category } = await categorizeQuest({ title: result.questName });
        onCreateQuest(questIdea.trim(), { aiResult: result, category, imageUrl: imageUrl || undefined });
        resetInput();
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

  const handleSocialStrategySubmit = async () => {
    if (questIdea.trim() && !isProcessing && !isProcessingSimple && !isProcessingSocial) {
      setIsProcessingSocial(true);
      toast({
        title: 'Planning Social Strategy...',
        description: 'The AI is drafting your campaign plan!',
      });
      try {
        const result = await generateSocialStrategyQuest({ strategyIdea: questIdea });
        onCreateQuest(questIdea.trim(), { socialStrategyResult: result, category: 'social' });
        resetInput();
      } catch (error) {
        console.error('Social Strategy Generation Error:', error);
        toast({
          variant: 'destructive',
          title: 'Generation Failed',
          description: 'The AI failed to generate a social strategy. Please try again.',
        });
      } finally {
        setIsProcessingSocial(false);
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
              onCreateQuest(transcription, { audioDataUri: base64Audio, typeOverride: 'voice', category });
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
              onCreateQuest('New Voice Quest', { audioDataUri: base64Audio, typeOverride: 'voice', category: 'other' });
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
        <div
          className={cn(
            'flex flex-col items-center gap-3 bg-gray-900 rounded-2xl p-3 transition-all border',
            inputFocused ? 'ring-2 ring-purple-500 border-purple-500' : 'border-gray-700'
          )}
        >
          <form onSubmit={handleSimpleSubmit} className="w-full">
            <div className="flex items-center gap-3 w-full">
              <Sparkles className="w-5 h-5 text-purple-400" />
              <Input 
                ref={inputRef}
                type="text" 
                placeholder="Create a new quest or paste an image URL..."
                className="flex-1 bg-transparent border-0 h-auto p-0 text-base ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0 outline-none text-gray-200 placeholder-gray-500"
                onFocus={() => setInputFocused(true)}
                onBlur={() => setInputFocused(false)}
                value={questIdea}
                onChange={(e) => setQuestIdea(e.target.value)}
                disabled={isProcessing || isProcessingSimple || isProcessingSocial}
              />
              <Button 
                type="button"
                size="icon"
                onClick={handleMicClick}
                disabled={isProcessing || isProcessingSimple || isProcessingSocial}
                className={cn(
                  "text-white rounded-full w-8 h-8 transition shrink-0",
                  isRecording ? "bg-red-600 hover:bg-red-500 animate-pulse" : "bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500"
                )}>
                <Mic className="w-4 h-4" />
              </Button>
              <Button 
                type="submit"
                size="icon"
                disabled={isProcessingSimple || isProcessing || isProcessingSocial || (!questIdea.trim() && !imageUrl)}
                className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-full w-8 h-8 hover:from-purple-500 hover:to-indigo-500 transition shrink-0">
                {isProcessingSimple ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              </Button>
            </div>
          </form>
          {imageUrl && (
            <div className="relative mt-2 w-full">
                <Image src={imageUrl} alt="Preview" width={400} height={200} className="rounded-lg object-cover w-full aspect-video" unoptimized/>
                <Button 
                    size="icon" 
                    variant="destructive"
                    onClick={() => setQuestIdea(questIdea.replace(imageUrl, '').trim())} 
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/50 hover:bg-red-500"
                >
                    <X className="w-4 h-4" />
                </Button>
            </div>
           )}
        </div>
        
        {inputFocused && questIdea && (
          <div className="flex gap-2">
             <Button 
              onClick={handleAiSubmit}
              size="sm"
              className="w-full bg-gradient-to-r from-purple-600/80 to-indigo-600/80 text-white rounded-lg h-auto px-4 py-2 hover:from-purple-500 hover:to-indigo-500 transition shrink-0 border border-purple-500/50"
              disabled={isProcessing || isProcessingSimple || isProcessingSocial || !questIdea.trim()}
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
             <Button 
              onClick={handleSocialStrategySubmit}
              size="sm"
              className="w-full bg-gradient-to-r from-pink-600/80 to-orange-600/80 text-white rounded-lg h-auto px-4 py-2 hover:from-pink-500 hover:to-orange-500 transition shrink-0 border border-pink-500/50"
              disabled={isProcessing || isProcessingSimple || isProcessingSocial || !questIdea.trim()}
              >
              {isProcessingSocial ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Planning...</>
              ) : (
                <>
                  <ImageIcon className="w-4 h-4 mr-2" />
                  Social Strategy
                </>
              )}
            </Button>
          </div>
        )}
      </div>
      
      {inputFocused && (
        <p className="text-xs text-gray-500 mt-2 ml-1">Tip: Use AI to break down big ideas into manageable quests! 🎮</p>
      )}
    </div>
  );
}
