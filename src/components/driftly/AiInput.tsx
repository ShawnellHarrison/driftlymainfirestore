'use client';
import { useState, useRef } from 'react';
import { Sparkles, Plus, Mic } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { transcribeAudio } from '@/ai/flows/transcribe-audio';

interface AiInputProps {
  onCreateQuest: (questIdea: string, audioDataUri?: string) => void;
}

export default function AiInput({ onCreateQuest }: AiInputProps) {
  const [inputFocused, setInputFocused] = useState(false);
  const [questIdea, setQuestIdea] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (questIdea.trim()) {
      onCreateQuest(questIdea.trim());
      setQuestIdea('');
      inputRef.current?.blur();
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
            toast({ title: 'Transcribing...', description: 'Please wait.' });
            try {
              const { transcription } = await transcribeAudio({ audioDataUri: base64Audio });
              onCreateQuest(transcription, base64Audio);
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
              onCreateQuest('New Voice Quest', base64Audio);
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
            type="button"
            size="icon"
            onClick={handleMicClick}
            className={cn(
              "text-white rounded-full w-8 h-8 transition shrink-0",
              isRecording ? "bg-red-600 hover:bg-red-500 animate-pulse" : "bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500"
            )}>
            <Mic className="w-4 h-4" />
          </Button>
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
