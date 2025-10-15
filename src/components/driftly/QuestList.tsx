'use client';
import { useState } from 'react';
import { ChevronDown, ChevronRight, Target, ShoppingCart, type LucideIcon, Calendar } from 'lucide-react';
import QuestItem from './QuestItem';
import type { Quest, QuestType } from '@/lib/types';
import { cn } from '@/lib/utils';
import { AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';

interface QuestListProps {
  title: string;
  quests: Quest[];
  icon: QuestType | 'daily';
  onCompleteTask: (id: string) => void;
}

const iconMap: Record<QuestType | 'daily', { component: LucideIcon; color: string; bgColor: string; textColor: string; borderColor: string; }> = {
  target: { // fallback
    component: Target,
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/30',
    textColor: 'text-blue-300',
    borderColor: 'border-blue-400/30',
  },
  daily: {
    component: Calendar,
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/30',
    textColor: 'text-blue-300',
    borderColor: 'border-blue-400/30',
  },
  shopping: {
    component: ShoppingCart,
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/30',
    textColor: 'text-emerald-300',
    borderColor: 'border-emerald-400/30',
  },
  note: {
    component: Target, // Or another icon
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/30',
    textColor: 'text-purple-300',
    borderColor: 'border-purple-400/30',
  },
  voice: {
    component: Target, // Or another icon
    color: 'text-green-400',
    bgColor: 'bg-green-500/30',
    textColor: 'text-green-300',
    borderColor: 'border-green-400/30',
  },
};

export default function QuestList({ title, quests, icon, onCompleteTask }: QuestListProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [showCompleted, setShowCompleted] = useState(false);
  
  const config = iconMap[icon] || iconMap.target;
  const IconComponent = config.component;
  
  const uncompletedQuests = quests.filter(q => !q.completed);
  const completedQuests = quests.filter(q => q.completed);

  const questsToShow = showCompleted ? completedQuests : uncompletedQuests;

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <button 
          onClick={() => setIsExpanded(prev => !prev)}
          className="flex items-center gap-2 text-gray-200 font-semibold font-headline flex-1"
        >
          {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          <IconComponent className={cn("w-4 h-4", config.color)} />
          <span>{title}</span>
        </button>
        {uncompletedQuests.length > 0 && (
          <span className={cn("text-xs px-2 py-0.5 rounded-full border", config.bgColor, config.textColor, config.borderColor)}>
            {uncompletedQuests.length}
          </span>
        )}
      </div>
      
      {isExpanded && (
        <div className="space-y-3">
          <AnimatePresence>
            {uncompletedQuests.map(quest => (
              <QuestItem key={quest.id} quest={quest} onComplete={() => onCompleteTask(quest.id)} />
            ))}
          </AnimatePresence>
          
          {completedQuests.length > 0 && (
            <div className="pt-2">
              <Button
                variant="ghost"
                size="sm"
                className="text-xs text-gray-400 hover:text-white hover:bg-gray-700/50"
                onClick={() => setShowCompleted(!showCompleted)}
              >
                {showCompleted ? 'Hide' : 'Show'} {completedQuests.length} Completed
              </Button>
            </div>
          )}

          {showCompleted && (
            <div className="space-y-3 pt-2">
              <AnimatePresence>
                {completedQuests.map(quest => (
                  <QuestItem key={quest.id} quest={quest} onComplete={() => {}} />
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
