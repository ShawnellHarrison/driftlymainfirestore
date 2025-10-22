'use client';
import { useState, useRef, DragEvent } from 'react';
import { Sparkles, Plus, Mic, Wand2, Loader2, Image as ImageIcon, X, UploadCloud } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { transcribeAudio } from '@/ai/flows/transcribe-audio';
import { generateNewQuest, type GenerateNewQuestOutput } from '@/ai/flows/generate-new-quest';
import { isFoodItem } from '@/ai/flows/is-food-item';
import { categorizeQuest } from '@/ai/flows/categorize-quest';
import { QuestCategory, QuestType } from '@/lib/types';
import Image from 'next/image';

interface AiInputProps {
  onCreateQuest: (questIdea: string, options: { audioDataUri?: string; imageDataUri?: string; aiResult?: GenerateNewQuestOutput; typeOverride?: QuestType; category?: QuestCategory; }) => void;
}

export default function AiInput({ onCreateQuest }: AiInputProps) {
  const [inputFocused, setInputFocused] = useState(false);
  const [questIdea, setQuestIdea] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isProcessingSimple, setIsProcessingSimple] = useState(false);
  const [imageDataUri, setImageDataUri] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const resetInput = () => {
    setQuestIdea('');
    setImageDataUri(null);
    inputRef.current?.blur();
  };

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
                onCreateQuest(questText, { typeOverride: 'shopping', category: 'chore' });
                toast({ title: 'Added to Shopping List!' });
              }}>
                Add to Shopping List
              </Button>
            ),
          });
        } else {
          const { category } = await categorizeQuest({ title: questText });
          onCreateQuest(questText, { imageDataUri: imageDataUri || undefined, category });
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
    if (questIdea.trim() && !isProcessing && !isProcessingSimple) {
      setIsProcessing(true);
      toast({
        title: 'Generating Quest...',
        description: 'The AI is crafting your new adventure!',
      });
      try {
        const result = await generateNewQuest({ questIdea });
        const { category } = await categorizeQuest({ title: result.questName });
        onCreateQuest(questIdea.trim(), { aiResult: result, category });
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

  const handleFileChange = (files: FileList | null) => {
    if (files && files[0]) {
      const file = files[0];
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          setImageDataUri(e.target?.result as string);
        };
        reader.readAsDataURL(file);
      } else {
        toast({
          variant: 'destructive',
          title: 'Invalid File Type',
          description: 'Please upload an image file.',
        });
      }
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileChange(e.dataTransfer.files);
  };

  return (
    <div className="p-4 bg-gray-800 border-b border-gray-700">
      <div className="space-y-3">
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            'flex flex-col items-center gap-3 bg-gray-900 rounded-2xl p-3 transition-all border',
            inputFocused ? 'ring-2 ring-purple-500 border-purple-500' : 'border-gray-700',
            isDragging && 'border-dashed border-purple-500 ring-2'
          )}
        >
          {isDragging && (
            <div className="absolute inset-0 bg-purple-900/50 flex flex-col items-center justify-center rounded-2xl z-10 pointer-events-none">
                <UploadCloud className="w-8 h-8 text-purple-300" />
                <p className="text-purple-300 font-semibold">Drop image to attach</p>
            </div>
          )}
          <form onSubmit={handleSimpleSubmit} className="w-full">
            <div className="flex items-center gap-3 w-full">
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
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={(e) => handleFileChange(e.target.files)}
                className="hidden" 
                accept="image/*"
              />
              <Button 
                type="button"
                size="icon"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing || isProcessingSimple}
                className="text-white rounded-full w-8 h-8 transition shrink-0 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-500 hover:to-gray-600">
                <ImageIcon className="w-4 h-4" />
              </Button>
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
                disabled={isProcessingSimple || isProcessing || !questIdea.trim()}
                className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-full w-8 h-8 hover:from-purple-500 hover:to-indigo-500 transition shrink-0">
                {isProcessingSimple ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              </Button>
            </div>
          </form>
          {imageDataUri && (
            <div className="relative mt-2 w-full">
                <Image src={imageDataUri} alt="Preview" width={400} height={200} className="rounded-lg object-cover w-full aspect-video" />
                <Button 
                    size="icon" 
                    variant="destructive"
                    onClick={() => setImageDataUri(null)} 
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/50 hover:bg-red-500"
                >
                    <X className="w-4 h-4" />
                </Button>
            </div>
           )}
        </div>
        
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
