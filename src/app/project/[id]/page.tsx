'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { type Quest, type ProjectSection } from '@/lib/types';
import AuthGuard from '@/components/auth/AuthGuard';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Check, FolderKanban, Loader2, Save } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

const SectionBox = ({
  section,
  onContentChange,
  onSave,
  isSaving,
}: {
  section: ProjectSection;
  onContentChange: (content: string) => void;
  onSave: () => void;
  isSaving: boolean;
}) => {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-800/50 rounded-2xl shadow-lg border border-gray-700 hover:border-purple-500/50 transition-all duration-300"
    >
      <div className="p-4 border-b border-gray-700 flex justify-between items-center">
        <h3 className="font-headline font-semibold text-lg text-purple-300">{section.title}</h3>
        <Button size="sm" onClick={onSave} disabled={isSaving}>
          {isSaving ? <Loader2 className="animate-spin" /> : <Save />}
          <span className="ml-2">{isSaving ? 'Saving...' : 'Save'}</span>
        </Button>
      </div>
      <div className="p-4">
        <Textarea
          value={section.content}
          onChange={(e) => onContentChange(e.target.value)}
          className="bg-transparent border-0 ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 min-h-[150px] text-base"
          placeholder={`Enter details for ${section.title}...`}
        />
      </div>
    </motion.div>
  );
};

function ProjectPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const questId = params.id as string;

  const questDocRef = useMemoFirebase(() => {
    if (!user || !questId) return null;
    return doc(firestore, 'users', user.uid, 'quests', questId);
  }, [firestore, user, questId]);

  const { data: quest, isLoading, error } = useDoc<Quest>(questDocRef);

  const [sections, setSections] = useState<ProjectSection[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (quest) {
      if (quest.project_sections && quest.project_sections.length > 0) {
        setSections(quest.project_sections);
      } else {
        // Initialize with default sections if empty
        const defaultSections: ProjectSection[] = [
          { title: 'Project Summary', content: '' },
          { title: 'Goals & Milestones', content: '' },
          { title: 'Resources & Notes', content: '' },
        ];
        setSections(defaultSections);
        // Persist the default sections back to Firestore
        if (questDocRef) {
          updateDocumentNonBlocking(questDocRef, { project_sections: defaultSections });
        }
      }
    }
  }, [quest, questDocRef]);

  const handleSectionContentChange = (index: number, content: string) => {
    const newSections = [...sections];
    newSections[index].content = content;
    setSections(newSections);
  };

  const handleSaveSections = async () => {
    if (!questDocRef) return;
    setIsSaving(true);
    try {
      await updateDocumentNonBlocking(questDocRef, { project_sections: sections });
      toast({
        title: 'Project Saved!',
        description: 'Your project details have been updated.',
      });
    } catch (e) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not save project details.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-purple-900 via-indigo-900 to-blue-900 p-4 text-white">
        <Loader2 className="h-16 w-16 animate-spin text-purple-400" />
        <p className="mt-4 text-lg">Loading Project...</p>
      </div>
    );
  }

  if (error || !quest) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-red-900 via-gray-900 to-black p-4 text-center">
        <h1 className="text-4xl font-bold text-white">Project Not Found</h1>
        <p className="mt-4 max-w-md text-lg text-gray-300">
          The project you're looking for doesn't exist or you don't have permission to view it.
        </p>
        <Button asChild className="mt-8">
          <a onClick={() => router.back()}>Go Back</a>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-slate-900 to-black p-4 font-body">
      <div className="max-w-4xl mx-auto">
        <header className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button onClick={() => router.push('/')} variant="outline" size="icon" className="h-9 w-9">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-3">
              <FolderKanban className="w-8 h-8 text-sky-400" />
              <div>
                <p className="text-sm text-sky-300">Project</p>
                <h1 className="text-2xl font-bold text-white font-headline">{quest.title}</h1>
              </div>
            </div>
          </div>
        </header>

        <main>
          <div className="grid grid-cols-1 md:grid-cols-1 lg:grid-cols-1 gap-6">
            <AnimatePresence>
              {sections.map((section, index) => (
                <SectionBox
                  key={index}
                  section={section}
                  onContentChange={(content) => handleSectionContentChange(index, content)}
                  onSave={handleSaveSections}
                  isSaving={isSaving}
                />
              ))}
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function ProjectDetailsPage() {
  return (
    <AuthGuard>
      <ProjectPage />
    </AuthGuard>
  );
}
