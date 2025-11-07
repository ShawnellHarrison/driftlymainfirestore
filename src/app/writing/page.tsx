'use client';
import React, { useState, useEffect, useMemo, Suspense, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { collection, doc, query, orderBy } from 'firebase/firestore';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { addDocumentNonBlocking, updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { SidebarProvider, Sidebar, SidebarTrigger, SidebarContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarHeader, SidebarInset, SidebarFooter } from '@/components/ui/sidebar';
import AuthGuard from '@/components/auth/AuthGuard';
import { type Writing, WritingCategory, type Quest } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Book, Clapperboard, Lightbulb, Plus, Trash2, Home, Sparkles as AppSparkles, Mic, Loader2, Wand2, PenSquare, Share2, Save, Lock } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { transcribeAudio } from '@/ai/flows/transcribe-audio';
import { categorizeWriting } from '@/ai/flows/categorize-writing';
import { generateWritingContent } from '@/ai/flows/generate-writing-content';
import { generateSocialStrategyQuest } from '@/ai/flows/generate-social-strategy-quest';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatDistanceToNow } from 'date-fns';
import Link from 'next/link';
import { useSubscription } from '@/hooks/use-subscription';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

const categoryIcons: Record<WritingCategory, React.ElementType> = {
  Chapter: Book,
  Screenplay: Clapperboard,
  Idea: Lightbulb,
};

const proCategories: WritingCategory[] = ['Chapter', 'Screenplay'];

function WritingPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { isPro } = useSubscription();

  const writingsCollectionRef = useMemoFirebase(() => user ? collection(firestore, 'users', user.uid, 'writing') : null, [firestore, user]);
  const questsCollectionRef = useMemoFirebase(() => user ? collection(firestore, 'users', user.uid, 'quests') : null, [firestore, user]);
  const writingsQuery = useMemoFirebase(() => writingsCollectionRef ? query(writingsCollectionRef, orderBy('createdAt', 'desc')) : null, [writingsCollectionRef]);
  const { data: writings, isLoading } = useCollection<Writing>(writingsQuery);

  const [selectedWritingId, setSelectedWritingId] = useState<string | null>(null);
  const [activeContent, setActiveContent] = useState('');
  const [activeTitle, setActiveTitle] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [showUpgradeDialog, setShowUpgradeDialog] = useState(false);

  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);
  const audioChunksRef = React.useRef<Blob[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const writingIdFromQuery = searchParams.get('id');
    if (writingIdFromQuery) {
      setSelectedWritingId(writingIdFromQuery);
    } else if (!isLoading && writings && writings.length > 0) {
      setSelectedWritingId(writings[0].id);
    }
  }, [searchParams, writings, isLoading]);

  const selectedWriting = useMemo(() => {
    if (!selectedWritingId) return null;
    return writings?.find(w => w.id === selectedWritingId) || null;
  }, [selectedWritingId, writings]);

  useEffect(() => {
    if (selectedWriting) {
      setActiveContent(selectedWriting.content);
      setActiveTitle(selectedWriting.title);
      setIsDirty(false);
    } else {
      setActiveContent('');
      setActiveTitle('');
      setIsDirty(false);
    }
  }, [selectedWriting]);

  useEffect(() => {
    if (selectedWriting) {
        if (activeContent !== selectedWriting.content || activeTitle !== selectedWriting.title) {
            setIsDirty(true);
        } else {
            setIsDirty(false);
        }
    }
  }, [activeContent, activeTitle, selectedWriting]);

  const handleCreateNew = async (category: WritingCategory) => {
    if (!user || !writingsCollectionRef || !questsCollectionRef) return;
    
    if (proCategories.includes(category) && !isPro) {
      setShowUpgradeDialog(true);
      return;
    }

    const title = `New ${category}`;
    const content = category === 'Screenplay' ? 'SCENE HEADING\n\n' : '';
  
    const newWriting: Omit<Writing, 'id'> = {
      userId: user.uid,
      title,
      content,
      category,
      createdAt: new Date().toISOString(),
    };
  
    const docRef = await addDocumentNonBlocking(writingsCollectionRef, newWriting);
  
    if (docRef?.id) {
        setSelectedWritingId(docRef.id);
        
        const newQuest: Omit<Quest, 'id'> = {
          userId: user.uid,
          title: `Continue: ${title}`,
          type: 'daily',
          xpReward: 20,
          completed: false,
          category: 'writing',
          writingId: docRef.id,
        };
        addDocumentNonBlocking(questsCollectionRef, newQuest);
    }
    
    toast({ title: `${category} created!`, description: `A new project has been added.`});
  };

  const handleSave = () => {
    if (!selectedWriting || !user || !isDirty) return;
    const docRef = doc(firestore, 'users', user.uid, 'writing', selectedWriting.id);
    updateDocumentNonBlocking(docRef, { content: activeContent, title: activeTitle, createdAt: new Date().toISOString() });
    setIsDirty(false);
    toast({ title: 'Saved ✓', description: 'Your changes have been saved.'});
  };

  const handleDelete = () => {
    if (!selectedWriting || !user) return;
    const docRef = doc(firestore, 'users', user.uid, 'writing', selectedWriting.id);
    deleteDocumentNonBlocking(docRef);
    toast({ title: 'Deleted!', description: `"${selectedWriting.title}" has been deleted.`});
    const currentIndex = writings?.findIndex(w => w.id === selectedWriting.id) ?? -1;
    if (writings && writings.length > 1 && currentIndex !== -1) {
        const nextIndex = currentIndex > 0 ? currentIndex - 1 : 1;
        setSelectedWritingId(writings[nextIndex].id);
    } else {
        setSelectedWritingId(null);
    }
  }

  const handleMicClick = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorderRef.current = new MediaRecorder(stream);
        audioChunksRef.current = [];
        mediaRecorderRef.current.ondataavailable = event => audioChunksRef.current.push(event.data);
        mediaRecorderRef.current.onstop = async () => {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const reader = new FileReader();
          reader.readAsDataURL(audioBlob);
          reader.onloadend = async () => {
            const base64Audio = reader.result as string;
            toast({ title: 'Transcribing Audio...', description: 'Please wait.' });
            try {
              const { transcription } = await transcribeAudio({ audioDataUri: base64Audio });
              const { category } = await categorizeWriting({ content: transcription });
              
              const newWriting: Omit<Writing, 'id'> = {
                userId: user!.uid,
                title: `Voice Note: ${new Date().toLocaleString()}`,
                content: transcription,
                category,
                createdAt: new Date().toISOString(),
                audioDataUri: base64Audio,
              };
            
              const docRef = await addDocumentNonBlocking(writingsCollectionRef!, newWriting);
              if (docRef?.id) {
                setSelectedWritingId(docRef.id);
              }

            } catch (e) {
                console.error(e);
              toast({ variant: 'destructive', title: 'Error', description: 'Could not process audio.' });
            }
          };
          stream.getTracks().forEach(track => track.stop());
        };
        mediaRecorderRef.current.start();
        setIsRecording(true);
        toast({ title: 'Recording...', description: 'Click mic again to stop.' });
      } catch (error) {
        toast({ variant: 'destructive', title: 'Microphone Error' });
      }
    }
  };

  const handleGenerateWithAi = async () => {
    const textarea = textareaRef.current;
    if (!selectedWriting || !textarea) return;

    const selectionStart = textarea.selectionStart;
    const selectionEnd = textarea.selectionEnd;
    const isTextSelected = selectionStart !== selectionEnd;
    
    const prompt = isTextSelected 
      ? textarea.value.substring(selectionStart, selectionEnd) 
      : activeContent;

    if (!prompt.trim()) return;

    setIsAiGenerating(true);
    toast({ title: 'AI is writing...', description: 'Please wait for the magic.' });

    try {
      const result = await generateWritingContent({ prompt });
      
      const newContent = 
        textarea.value.substring(0, selectionEnd) + 
        (isTextSelected ? '' : '\n\n') +
        result.generatedContent + 
        textarea.value.substring(selectionEnd);
      setActiveContent(newContent);
      
    } catch(e) {
      console.error(e);
      toast({ variant: 'destructive', title: 'AI Error', description: 'Could not generate content.' });
    } finally {
      setIsAiGenerating(false);
    }
  }

  const handleGenerateSocialPost = async () => {
    if (!selectedWriting || !user || !questsCollectionRef) return;
  
    const postIdea = `A social media post about my writing titled "${activeTitle}". Here's a snippet: ${activeContent.substring(0, 200)}`;
    
    setIsAiGenerating(true);
    toast({ title: 'Generating Social Strategy...', description: 'The AI is drafting your content plan.' });
  
    try {
      const socialStrategyResult = await generateSocialStrategyQuest({ strategyIdea: postIdea });
      
      const { campaignTitle, contentPillars, postIdeas, postingSchedule, hashtags } = socialStrategyResult;
      const strategyDetails = `**Content Pillars:**\n* ${contentPillars.join('\n* ')}\n\n**Post Ideas:**\n* ${postIdeas.join('\n* ')}\n\n**Schedule:** ${postingSchedule}`;

      const newQuest: Omit<Quest, 'id'> = {
        title: campaignTitle,
        type: 'daily',
        xpReward: 50,
        completed: false,
        userId: user.uid,
        category: 'social',
        description: strategyDetails,
        hashtags: hashtags,
        socialPostType: 'story',
      };
  
      await addDocumentNonBlocking(questsCollectionRef, newQuest);
  
      toast({
        title: '📱 Social Strategy Planned! 📱',
        description: `"${campaignTitle}" is ready in your main quest list.`,
      });
  
    } catch(e) {
      console.error(e);
      toast({ variant: 'destructive', title: 'AI Error', description: 'Could not generate social post.' });
    } finally {
      setIsAiGenerating(false);
    }
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const textarea = e.target;
    let value = textarea.value;
    const selectionStart = textarea.selectionStart;

    if (selectedWriting?.category === 'Screenplay' && e.nativeEvent instanceof InputEvent) {
      const currentLineIndex = value.substring(0, selectionStart).split('\n').length - 1;
      const lines = value.split('\n');
      const currentLine = lines[currentLineIndex];

      if (e.nativeEvent.data === '\n' && currentLineIndex > 0) { // Enter key pressed
        const prevLine = lines[currentLineIndex - 1];
        
        // From Scene Heading -> Action
        if (prevLine.startsWith('INT.') || prevLine.startsWith('EXT.')) {
            value = lines.slice(0, currentLineIndex).join('\n') + '\n\n' + lines.slice(currentLineIndex).join('\n');
            // This is a simplified way to move cursor. A real rich editor would be better.
            setTimeout(() => { textarea.selectionStart = textarea.selectionEnd = selectionStart + 1; }, 0);
        }
        // From Character -> Dialogue
        else if (prevLine.trim().length > 0 && prevLine.toUpperCase() === prevLine && !prevLine.includes('(')) {
            value = lines.slice(0, currentLineIndex).join('\n') + '\n\t' + lines.slice(currentLineIndex).join('\n');
            setTimeout(() => { textarea.selectionStart = textarea.selectionEnd = selectionStart + 2; }, 0);
        }
        // From Dialogue -> New Character
         else if (prevLine.startsWith('\t')) {
            value = lines.slice(0, currentLineIndex).join('\n') + '\n\n' + lines.slice(currentLineIndex).join('\n');
            setTimeout(() => { textarea.selectionStart = textarea.selectionEnd = selectionStart + 2; }, 0);
        }
      }
    }
    setActiveContent(value);
  }

  const writingsByCategory = (category: WritingCategory) => {
    return writings?.filter(w => w.category === category) || [];
  };

  return (
    <>
      <SidebarProvider>
        <Sidebar side="left" className="border-r border-gray-700">
          <SidebarHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                  <PenSquare className="w-6 h-6 text-purple-400" />
                  <h2 className="text-lg font-bold text-white font-headline">Writing Projects</h2>
              </div>
              <SidebarTrigger />
            </div>
          </SidebarHeader>
          <SidebarContent className="p-2">
            <SidebarMenu>
              {(['Idea', 'Chapter', 'Screenplay'] as WritingCategory[]).map(category => (
                <SidebarMenuItem key={category}>
                  <h3 className="text-sm font-semibold text-gray-400 px-2 mt-2 mb-1 flex items-center gap-2">
                    {React.createElement(categoryIcons[category], { className: 'w-4 h-4' })}
                    {category}s
                    {proCategories.includes(category) && <span className="text-xs bg-yellow-500/20 text-yellow-400 px-1.5 py-0.5 rounded-full border border-yellow-500/30">PRO</span>}
                  </h3>
                  {writingsByCategory(category).map(writing => (
                    <SidebarMenuButton 
                      key={writing.id} 
                      onClick={() => setSelectedWritingId(writing.id)}
                      isActive={selectedWritingId === writing.id}
                      className="justify-between"
                    >
                      <span className="truncate flex-1">{writing.title}</span>
                    </SidebarMenuButton>
                  ))}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarContent>
          <SidebarFooter>
              <Button asChild variant="ghost"><Link href="/"><Home className="mr-2"/> Back to Quests</Link></Button>
              <Select onValueChange={(value: WritingCategory) => handleCreateNew(value)}>
                  <SelectTrigger className="w-full">
                      <Plus className="w-4 h-4 mr-2" />
                      <span>New Project</span>
                  </SelectTrigger>
                  <SelectContent>
                      <SelectItem value="Idea">New Idea</SelectItem>
                      <SelectItem value="Chapter" disabled={!isPro}>
                        <div className="flex items-center justify-between w-full">
                          <span>New Chapter</span>
                          {!isPro && <Lock className="w-4 h-4 ml-2 text-yellow-500" />}
                        </div>
                      </SelectItem>
                      <SelectItem value="Screenplay" disabled={!isPro}>
                        <div className="flex items-center justify-between w-full">
                          <span>New Screenplay</span>
                          {!isPro && <Lock className="w-4 h-4 ml-2 text-yellow-500" />}
                        </div>
                      </SelectItem>
                  </SelectContent>
              </Select>
          </SidebarFooter>
        </Sidebar>

        <SidebarInset className="bg-gray-900 text-white">
          <header className="p-4 flex items-center justify-between border-b border-gray-700">
            <div className="flex items-center gap-4 flex-1 min-w-0">
              <SidebarTrigger className="md:hidden" />
              {selectedWriting ? (
                  <input 
                      type="text"
                      value={activeTitle}
                      onChange={(e) => setActiveTitle(e.target.value)}
                      className="text-xl font-bold bg-transparent border-0 ring-0 focus:ring-0 focus:outline-none p-0 w-full truncate"
                      placeholder="Untitled Project"
                  />
              ) : !isLoading && <span className="text-xl font-bold">Select or create a project</span>}
              {isLoading && <AppSparkles className="h-6 w-6 animate-spin text-purple-400" />}
            </div>
            <div className="flex items-center gap-2">
              {selectedWriting && (
                <>
                  <Button variant="ghost" size="icon" onClick={handleDelete}><Trash2 className="text-red-400"/></Button>
                  <Button onClick={handleSave} disabled={!isDirty} size="icon" variant="ghost">
                      <Save className={isDirty ? "text-yellow-400 animate-pulse" : ""} />
                  </Button>
                </>
              )}
              <Button
                  size="icon"
                  onClick={handleMicClick}
                  className={isRecording ? 'bg-red-500 animate-pulse' : ''}
              >
                  <Mic />
              </Button>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto p-6 relative">
            {isLoading && !selectedWriting && (
              <div className="flex items-center justify-center h-full">
                  <AppSparkles className="h-16 w-16 animate-spin text-purple-400" />
              </div>
            )}
            {selectedWriting ? (
              <div className="h-full flex flex-col">
                <Textarea 
                  ref={textareaRef}
                  value={activeContent}
                  onChange={handleContentChange}
                  placeholder={`Start writing your ${selectedWriting.category.toLowerCase()} here...`}
                  className="flex-1 w-full bg-gray-800 border-gray-700 rounded-lg p-4 text-base resize-none focus-visible:ring-purple-500 font-code"
                />
                <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
                  <span>
                      {`Last updated ${formatDistanceToNow(new Date(selectedWriting.createdAt), { addSuffix: true })}`}
                  </span>
                  {selectedWriting.audioDataUri && (
                      <Button variant="link" size="sm" onClick={() => new Audio(selectedWriting.audioDataUri).play()}>Play Voice Note</Button>
                  )}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button onClick={handleGenerateWithAi} disabled={isAiGenerating || !activeContent.trim()}>
                      {isAiGenerating ? <Loader2 className="animate-spin mr-2"/> : <Wand2 className="mr-2"/>}
                      Continue with AI
                  </Button>
                  <Button onClick={handleGenerateSocialPost} variant="outline" disabled={isAiGenerating || !activeContent.trim()}>
                      {isAiGenerating ? <Loader2 className="animate-spin mr-2"/> : <Share2 className="mr-2"/>}
                      Create Social Post
                  </Button>
                </div>
                <p className="text-xs text-gray-500 mt-2">Tip: Highlight text and click "Continue with AI" to have it continue from your selection.</p>
              </div>
            ) : !isLoading && writings?.length === 0 && (
              <div className="text-center h-full flex flex-col items-center justify-center">
                  <h3 className="text-2xl font-bold">Welcome to your Writing Space</h3>
                  <p className="text-gray-400 mt-2">Create a new project to get started.</p>
                  <Button className="mt-4" onClick={() => handleCreateNew('Idea')}>
                      <Plus className="mr-2"/> Create your first project
                  </Button>
              </div>
            )}
          </main>
        </SidebarInset>
      </SidebarProvider>

      <AlertDialog open={showUpgradeDialog} onOpenChange={setShowUpgradeDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>✨ Upgrade to Driftly Pro</AlertDialogTitle>
            <AlertDialogDescription>
              Unlock premium templates like Chapter and Screenplay to supercharge your writing projects.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="text-sm text-muted-foreground">
            <p className="font-bold mb-2">Premium includes:</p>
            <ul className="list-disc pl-5 space-y-1">
                <li>Chapter and Screenplay templates</li>
                <li>Advanced AI writing tools</li>
                <li>Priority support</li>
            </ul>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Maybe Later</AlertDialogCancel>
            <AlertDialogAction onClick={() => router.push('/profile')}>Upgrade Now</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function SuspendedWritingPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <WritingPage />
    </Suspense>
  )
}

export default function Writing() {
    return (
        <AuthGuard>
            <SuspendedWritingPage />
        </AuthGuard>
    )
}
