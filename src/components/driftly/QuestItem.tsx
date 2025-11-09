'use client';

import {
  Calendar, MessageSquare, MoreHorizontal, Mic, ShoppingCart, type LucideIcon, CheckCircle,
  Briefcase, Clock, User, MapPin, Repeat, Users, BookOpen, Target, Activity, Tag, Info, Hash, Play, Bot, PenSquare, Share2, FolderKanban
} from 'lucide-react';
import type { Quest, QuestType } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { transcribeAudio } from '@/ai/flows/transcribe-audio';
import { useToast } from '@/hooks/use-toast';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { format, parseISO } from 'date-fns';
import Image from 'next/image';
import Link from 'next/link';
import { useUser, useFirestore } from '@/firebase';
import { updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { doc } from 'firebase/firestore';
import ScheduleQuestDialog from './ScheduleQuestDialog';


interface QuestItemProps {
  quest: Quest;
  onComplete: () => void;
  onEditDetails: (quest: Quest) => void;
  onTagClick: (tag: string) => void;
}

const questTypeConfig: Record<QuestType, { icon: LucideIcon, color: string, checked: string, hover: string }> = {
  note: {
    icon: MessageSquare,
    color: 'border-purple-500',
    checked: 'checked:bg-purple-600',
    hover: 'hover:border-purple-500/50',
  },
  voice: {
    icon: Mic,
    color: 'border-green-500',
    checked: 'checked:bg-green-600',
    hover: 'hover:border-green-500/50',
  },
  shopping: {
    icon: ShoppingCart,
    color: 'border-emerald-500',
    checked: 'checked:bg-emerald-600',
    hover: 'hover:border-emerald-500/50',
  },
  daily: {
    icon: Calendar,
    color: 'border-blue-500',
    checked: 'checked:bg-blue-600',
    hover: 'hover:border-blue-500/50',
  }
};

const DetailChip = ({ icon: Icon, text, color, onClick }: { icon: LucideIcon, text: string, color?: string, onClick?: () => void }) => {
  if (!text) return null;
  
  const chipClasses = cn("flex items-center gap-1.5 text-xs text-gray-400 bg-gray-700/50 px-2 py-1 rounded-full", color, onClick && "cursor-pointer hover:bg-gray-600/50 transition-colors");

  if (onClick) {
    return (
        <button onClick={onClick} className={chipClasses}>
            <Icon className="w-3 h-3" />
            <span>{text}</span>
        </button>
    );
  }

  return (
    <div className={chipClasses}>
      <Icon className="w-3 h-3" />
      <span>{text}</span>
    </div>
  );
};

const TagChip = ({ tag, onTagClick }: { tag: string, onTagClick: (tag: string) => void }) => {
  return (
    <button onClick={() => onTagClick(tag)} className="flex items-center gap-1.5 text-xs text-cyan-300 bg-cyan-500/20 px-2 py-1 rounded-full hover:bg-cyan-500/30 transition-colors">
      <Tag className="w-3 h-3" />
      <span>{tag}</span>
    </button>
  );
};


const QuestSpecificDetails = ({ quest, onScheduleClick }: { quest: Quest; onScheduleClick: () => void; }) => {
  const details = [];

  const dateToParse = quest.scheduledFor || quest.deadline;
  if (dateToParse) {
    try {
      const formattedDate = format(parseISO(dateToParse), 'MMM d');
      details.push(<DetailChip key="date" icon={Calendar} text={formattedDate} onClick={onScheduleClick} color="text-indigo-400" />);
    } catch (e) {
      details.push(<DetailChip key="date-raw" icon={Calendar} text={dateToParse} onClick={onScheduleClick} color="text-indigo-400" />);
    }
  }

  switch (quest.category) {
    case 'project':
      if (quest.projectName) details.push(<DetailChip key="project" icon={Briefcase} text={quest.projectName} />);
      if (quest.priority) details.push(<DetailChip key="priority" icon={Info} text={`${quest.priority} priority`} />);
      if (quest.estimatedTime) details.push(<DetailChip key="time" icon={Clock} text={quest.estimatedTime} />);
      break;
    case 'personal':
      if (quest.location) details.push(<DetailChip key="location" icon={MapPin} text={quest.location} />);
      if (quest.recurring) details.push(<DetailChip key="recurring" icon={Repeat} text={quest.recurring} />);
      if (quest.goalType) details.push(<DetailChip key="goal" icon={Target} text={quest.goalType} />);
      break;
    case 'social':
      if (quest.socialPlatform) details.push(<DetailChip key="platform" icon={Play} text={quest.socialPlatform} />);
      if (quest.socialPostType) details.push(<DetailChip key="post-type" icon={Tag} text={quest.socialPostType} />);
      if (quest.eventName) details.push(<DetailChip key="event" icon={Calendar} text={quest.eventName} />);
      if (quest.location) details.push(<DetailChip key="location" icon={MapPin} text={quest.location} />);
      if (quest.peopleInvolved && quest.peopleInvolved.length > 0) details.push(<DetailChip key="people" icon={Users} text={`${quest.peopleInvolved.length} people`} />);
      break;
    case 'learning':
      if (quest.skill) details.push(<DetailChip key="skill" icon={BookOpen} text={quest.skill} />);
      if (quest.timeCommitment) details.push(<DetailChip key="commitment" icon={Clock} text={quest.timeCommitment} />);
      break;
    case 'health':
      if (quest.healthType) details.push(<DetailChip key="healthType" icon={Activity} text={quest.healthType} />);
      if (quest.duration) details.push(<DetailChip key="duration" icon={Clock} text={quest.duration} />);
      if (quest.doctorName) details.push(<DetailChip key="doctor" icon={User} text={quest.doctorName} />);
      break;
    case 'writing':
        // No specific chips for writing, it's handled differently
        break;
    default:
      if (quest.category && quest.category !== 'other') details.push(<DetailChip key="category" icon={Tag} text={quest.category} />);
      break;
  }

  if (details.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 mt-2">
      {details}
    </div>
  );
};


const ActionButtons = ({ quest, onEditDetails, onSchedule }: { quest: Quest; onEditDetails: (quest: Quest) => void; onSchedule: () => void; }) => {
  const { toast } = useToast();
  const { user } = useUser();
  const firestore = useFirestore();
  const [isTranscribing, setIsTranscribing] = useState(false);

  const handleShare = () => {
    if (!user || !firestore) return;
    const questDocRef = doc(firestore, 'users', user.uid, 'quests', quest.id);
    updateDocumentNonBlocking(questDocRef, { shared: true });
    const shareUrl = `${window.location.origin}/share/${quest.id}`;
    navigator.clipboard.writeText(shareUrl);
    toast({
      title: "🔗 Link Copied!",
      description: "Your shopping list is now public and the link is on your clipboard.",
    });
  };

  const handleTranscribe = async () => {
    if (quest.audioDataUri) {
      setIsTranscribing(true);
      try {
        const { transcription } = await transcribeAudio({ audioDataUri: quest.audioDataUri });
        toast({
          title: 'Transcription',
          description: transcription,
        });
      } catch (error) {
        toast({
          variant: "destructive",
          title: 'Error',
          description: 'Failed to transcribe audio.',
        });
        console.error(error);
      } finally {
        setIsTranscribing(false);
      }
    }
  };

  if (quest.category === 'writing' && quest.writingId) {
    return (
      <Button asChild className="flex items-center gap-1 text-xs bg-stone-500/20 text-stone-400 px-3 py-1.5 rounded-full hover:bg-stone-500/30 transition border border-stone-500/30 h-auto">
        <Link href={`/writing?id=${quest.writingId}`}>
          <PenSquare className="w-3 h-3" />
          Open in Editor
        </Link>
      </Button>
    )
  }

  if (quest.category === 'project') {
    return (
       <Button asChild className="flex items-center gap-1 text-xs bg-sky-500/20 text-sky-400 px-3 py-1.5 rounded-full hover:bg-sky-500/30 transition border border-sky-500/30 h-auto">
        <Link href={`/project/${quest.id}`}>
          <FolderKanban className="w-3 h-3" />
          Open Project
        </Link>
      </Button>
    )
  }

  return (
    <>
      <Button onClick={onSchedule} className="flex items-center gap-1 text-xs bg-indigo-500/20 text-indigo-400 px-3 py-1.5 rounded-full hover:bg-indigo-500/30 transition border border-indigo-500/30 h-auto">
        <Calendar className="w-3 h-3" />
        Schedule
      </Button>
      {quest.type === 'note' && (
         <Button 
            className="flex items-center gap-1 text-xs bg-gray-700 text-gray-400 px-3 py-1.5 rounded-full hover:bg-gray-600 transition h-auto"
            onClick={() => onEditDetails(quest)}
          >
            <MessageSquare className="w-3 h-3" />
            Add details
          </Button>
      )}
      {quest.type === 'voice' && (
        <>
          <Button className="flex items-center gap-1 text-xs bg-green-500/20 text-green-400 px-3 py-1.5 rounded-full hover:bg-green-500/30 transition border border-green-500/30 h-auto"
            onClick={() => {
              if (quest.audioDataUri) {
                const audio = new Audio(quest.audioDataUri);
                audio.play();
              }
            }}
          >
            <Mic className="w-3 h-3" />
            Play
          </Button>
          <Button 
            className="flex items-center gap-1 text-xs bg-gray-700 text-gray-400 px-3 py-1.5 rounded-full hover:bg-gray-600 transition h-auto"
            onClick={handleTranscribe}
            disabled={isTranscribing}
          >
            {isTranscribing ? 'Transcribing...' : 'Transcribe'}
          </Button>
        </>
      )}
       {quest.type === 'shopping' && (
        <>
          <Button className="flex items-center gap-1 text-xs bg-emerald-500/20 text-emerald-400 px-3 py-1.5 rounded-full hover:bg-emerald-500/30 transition border border-emerald-500/30 h-auto" onClick={() => onEditDetails(quest)}>
            <ShoppingCart className="w-3 h-3" />
            Edit list
          </Button>
          <Button className="flex items-center gap-1 text-xs bg-sky-500/20 text-sky-400 px-3 py-1.5 rounded-full hover:bg-sky-500/30 transition border border-sky-500/30 h-auto" onClick={handleShare}>
              <Share2 className="w-3 h-3" />
              Share
          </Button>
        </>
      )}
      {quest.type === 'daily' && (
          <Button 
            className="flex items-center gap-1 text-xs bg-gray-700 text-gray-400 px-3 py-1.5 rounded-full hover:bg-gray-600 transition h-auto"
            onClick={() => onEditDetails(quest)}
          >
            <MessageSquare className="w-3 h-3" />
            View/Edit Details
          </Button>
      )}
    </>
  );
};

const QuestDescription = ({ quest }: { quest: Quest }) => {
  const hasContent = quest.description || quest.imageUrl || (quest.type === 'shopping' && quest.shoppingList && quest.shoppingList.length > 0);
  if (!hasContent) return null;

  return (
    <div className="mt-2 space-y-2">
      {quest.imageUrl && (
        <div className="relative w-full aspect-video rounded-md overflow-hidden">
          <Image src={quest.imageUrl} alt="Quest image" fill objectFit="cover" unoptimized/>
        </div>
      )}
      {quest.description && (
        quest.description.split('\n').filter(line => line.trim() !== '').map((line, index) => {
            if (line.startsWith('* ')) {
                return (
                    <ul key={index} className="text-xs text-gray-500 list-disc pl-5 space-y-1 mt-1">
                        <li className="text-gray-400">{line.replace('* ', '')}</li>
                    </ul>
                );
            }
            if (line.startsWith('**')) {
                 return <h4 key={index} className="text-xs font-semibold text-gray-400 mt-2">{line.replace(/\*\*/g, '')}</h4>
            }
            return <p key={index} className="text-xs text-gray-400">{line}</p>
        })
      )}
      {quest.type === 'shopping' && quest.shoppingList && quest.shoppingList.length > 0 && (
         <ul className="text-sm text-gray-400 space-y-1 mt-1">
            {quest.shoppingList.map((item, index) => (
                <li key={index} className="flex items-center gap-2">
                    <span className={cn(item.completed && "line-through text-gray-500")}>{item.name}</span>
                </li>
            ))}
        </ul>
      )}
    </div>
  );
};

const SocialPostDetails = ({ quest }: { quest: Quest }) => {
  if ((!quest.hashtags || quest.hashtags.length === 0)) {
    return null;
  }

  return (
    <div className="mt-3 pt-3 border-t border-gray-700 space-y-3">
       {quest.hashtags && quest.hashtags.length > 0 && (
        <div>
           <h4 className="text-xs font-semibold text-gray-400 mb-1 flex items-center gap-1.5"><Hash className="w-3 h-3" /> Campaign Hashtags</h4>
           <div className="flex flex-wrap gap-1.5">
            {quest.hashtags.map(tag => (
              <span key={tag} className="text-xs bg-sky-500/20 text-sky-300 px-2 py-0.5 rounded">#{tag}</span>
            ))}
           </div>
        </div>
      )}
    </div>
  )
}


export default function QuestItem({ quest, onComplete, onEditDetails, onTagClick }: QuestItemProps) {
  const config = questTypeConfig[quest.type] || questTypeConfig.note;
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const [isScheduling, setIsScheduling] = useState(false);

  const handleScheduleQuest = (date: Date) => {
    if (!user) return;
    const questDocRef = doc(firestore, 'users', user.uid, 'quests', quest.id);
    const scheduledFor = format(date, 'yyyy-MM-dd');
    updateDocumentNonBlocking(questDocRef, { scheduledFor });
    setIsScheduling(false);
    toast({
      title: 'Quest Scheduled!',
      description: `${quest.title} scheduled for ${format(date, 'EEEE, MMM d')}.`
    });
  };

  const isHealthQuest = quest.category === 'health';
  const isSocialQuest = quest.category === 'social';
  const isWritingQuest = quest.category === 'writing';
  const isProjectQuest = quest.category === 'project';
  
  let borderColor = config.color;
  let checkedColor = config.checked;

  if (isHealthQuest) {
    borderColor = 'border-red-500';
    checkedColor = 'checked:bg-red-600';
  } else if (isSocialQuest) {
    borderColor = 'border-pink-500';
    checkedColor = 'checked:bg-pink-600';
  } else if (isWritingQuest) {
    borderColor = 'border-stone-500';
    checkedColor = 'checked:bg-stone-600';
  } else if (isProjectQuest) {
    borderColor = 'border-sky-500';
    checkedColor = 'checked:bg-sky-600';
  }


  return (
    <>
      <motion.div
        layout
        initial={{ opacity: 0, y: -20, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className={cn(
          "bg-gradient-to-r from-gray-800 to-gray-900 border-2 border-gray-700 rounded-xl p-4 transition group", 
          quest.completed ? "opacity-50" : "cursor-pointer " + config.hover,
          isSocialQuest && "from-pink-900/20 to-orange-900/20",
          isWritingQuest && "from-stone-900/20 to-gray-900/20",
          isProjectQuest && "from-sky-900/20 to-cyan-900/20"
        )}>
        <div className="flex items-start gap-3">
          <input 
            type="checkbox" 
            id={`quest-${quest.id}`}
            onChange={onComplete}
            checked={quest.completed}
            disabled={quest.completed}
            className={cn("mt-1 w-5 h-5 rounded border-2 bg-gray-900 form-checkbox", borderColor, checkedColor, quest.completed ? "cursor-not-allowed" : "cursor-pointer", 'focus:ring-0 focus:ring-offset-0')}
          />
          <div className="flex-1">
            <div className="flex items-center flex-wrap gap-2">
              <p className={cn("font-medium font-headline", quest.completed ? "text-gray-500 line-through" : "text-gray-200")}>
                {quest.title}
              </p>
              {!quest.completed && <span className="text-xs bg-yellow-500/20 text-yellow-400 px-2 py-0.5 rounded-full border border-yellow-500/30">+{quest.xpReward} XP</span>}
              {quest.completed && <CheckCircle className="w-4 h-4 text-green-500" />}
              {quest.type === 'voice' && !quest.completed && <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full border border-green-500/30">Voice Quest</span>}
              {isHealthQuest && !quest.completed && <span className="text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full border border-red-500/30">Health</span>}
              {isSocialQuest && !quest.completed && <span className="text-xs bg-pink-500/20 text-pink-400 px-2 py-0.5 rounded-full border border-pink-500/30">Social Strategy</span>}
              {isWritingQuest && !quest.completed && <span className="text-xs bg-stone-500/20 text-stone-400 px-2 py-0.5 rounded-full border border-stone-500/30 flex items-center gap-1"><PenSquare className="w-3 h-3"/> Writing</span>}
              {isProjectQuest && !quest.completed && <span className="text-xs bg-sky-500/20 text-sky-400 px-2 py-0.5 rounded-full border border-sky-500/30 flex items-center gap-1"><FolderKanban className="w-3 h-3"/> Project</span>}
            </div>
            {!quest.completed && (
                <div className="flex flex-wrap items-center gap-2 mt-2">
                    <QuestSpecificDetails quest={quest} onScheduleClick={() => setIsScheduling(true)} />
                    {quest.tags?.map(tag => <TagChip key={tag} tag={tag} onTagClick={onTagClick} />)}
                </div>
            )}
          </div>
          {!quest.completed && (
            <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition text-gray-500 hover:text-gray-300 h-6 w-6">
              <MoreHorizontal className="w-5 h-5" />
            </Button>
          )}
        </div>
        
        <div className="pl-8">
          <QuestDescription quest={quest} />
          {isSocialQuest && <SocialPostDetails quest={quest} />}
        </div>

        {!quest.completed && (
          <div className="flex gap-2 mt-3 pl-8">
            <ActionButtons quest={quest} onEditDetails={onEditDetails} onSchedule={() => setIsScheduling(true)} />
          </div>
        )}
      </motion.div>
      <ScheduleQuestDialog 
        isOpen={isScheduling}
        onClose={() => setIsScheduling(false)}
        onSchedule={handleScheduleQuest}
        initialDate={quest.scheduledFor ? parseISO(quest.scheduledFor) : new Date()}
      />
    </>
  );
}
