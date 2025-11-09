'use client';
import { useState } from 'react';
import { Briefcase, ChevronDown, ChevronRight, PenSquare, School, Heart, User, Sparkles, ShoppingCart, type LucideIcon, Calendar, Users, Home, Plus, FolderKanban } from 'lucide-react';
import QuestItem from './QuestItem';
import type { Quest, QuestCategory, QuestType } from '@/lib/types';
import { cn } from '@/lib/utils';
import { AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';

interface QuestListProps {
  title: string;
  quests: Quest[];
  allQuests: Quest[]; // All quests of this type, for the "Show All" view
  icon: QuestType | 'daily';
  onCompleteTask: (id: string) => void;
  onEditDetails: (quest: Quest) => void;
  onTagClick: (tag: string) => void;
  onAddQuest?: (category: QuestCategory) => void;
  allowFiltering?: boolean;
  defaultExpanded?: boolean;
}

const iconMap: Record<QuestType | 'daily', { component: LucideIcon; color: string; bgColor: string; textColor: string; borderColor: string; }> = {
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
    component: Calendar, 
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/30',
    textColor: 'text-purple-300',
    borderColor: 'border-purple-400/30',
  },
  voice: {
    component: Calendar, 
    color: 'text-green-400',
    bgColor: 'bg-green-500/30',
    textColor: 'text-green-300',
    borderColor: 'border-green-400/30',
  },
};

const categoryFilters: { name: QuestCategory | 'all', icon: LucideIcon }[] = [
  { name: 'all', icon: Sparkles },
  { name: 'project', icon: FolderKanban },
  { name: 'personal', icon: Home },
  { name: 'writing', icon: PenSquare },
  { name: 'social', icon: Users },
  { name: 'learning', icon: School },
  { name: 'health', icon: Heart },
  { name: 'other', icon: Sparkles },
];


export default function QuestList({ title, quests, allQuests, icon, onCompleteTask, onEditDetails, onTagClick, onAddQuest, allowFiltering = false, defaultExpanded = true }: QuestListProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [showCompleted, setShowCompleted] = useState(false);
  const [activeFilter, setActiveFilter] = useState<QuestCategory | 'all'>('all');
  const [showAll, setShowAll] = useState(false);
  
  const config = iconMap[icon] || iconMap.daily;
  const IconComponent = config.component;
  
  const sourceQuests = showAll ? allQuests : quests;
  
  const filteredQuests = sourceQuests.filter(quest => {
    if (activeFilter === 'all') return true;
    return quest.category === activeFilter;
  });
  
  const uncompletedQuests = filteredQuests.filter(q => !q.completed);
  const completedQuests = filteredQuests.filter(q => q.completed);

  const handleAddQuestClick = () => {
    if (onAddQuest && activeFilter !== 'all') {
      onAddQuest(activeFilter);
    }
  }


  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <button 
          onClick={() => setIsExpanded(prev => !prev)}
          className="flex items-center gap-2 text-gray-200 font-semibold font-headline flex-1"
        >
          {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          <IconComponent className={cn("w-4 h-4", config.color)} />
          <span>{showAll ? `All ${title}` : title}</span>
        </button>
        {isExpanded && onAddQuest && activeFilter !== 'all' && (
           <Button
            size="sm"
            variant="ghost"
            onClick={handleAddQuestClick}
            className="flex items-center gap-1.5 h-auto text-xs px-2 py-1 bg-gray-700/50 hover:bg-gray-600/50 text-purple-300"
          >
            <Plus className="w-3 h-3" />
            Add Quest
          </Button>
        )}
        {uncompletedQuests.length > 0 && (
          <span className={cn("text-xs px-2 py-0.5 rounded-full border", config.bgColor, config.textColor, config.borderColor)}>
            {uncompletedQuests.length}
          </span>
        )}
      </div>

      {isExpanded && allowFiltering && (
        <div className="flex items-center gap-1 overflow-x-auto pb-3 -mx-4 px-4">
          {categoryFilters.map(filter => {
              if (filter.name === 'other') return null; // Don't show 'other' as a primary filter
              return (
                <Button 
                  key={filter.name}
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveFilter(filter.name)}
                  className={cn(
                    "flex-shrink-0 flex items-center gap-2 text-xs px-3 py-1.5 h-auto rounded-full transition",
                    activeFilter === filter.name 
                      ? "bg-purple-600 text-white" 
                      : "bg-gray-700/50 text-gray-300 hover:bg-gray-600/50 hover:text-white"
                  )}
                >
                  <filter.icon className="w-4 h-4" />
                  <span className="capitalize">{filter.name === 'personal' ? 'Home' : filter.name}</span>
                </Button>
              )
            }
          )}
        </div>
      )}
      
      {isExpanded && (
        <div className="space-y-3">
          <AnimatePresence>
            {uncompletedQuests.map(quest => (
              <QuestItem key={quest.id} quest={quest} onComplete={() => onCompleteTask(quest.id)} onEditDetails={onEditDetails} onTagClick={onTagClick} />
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
                  <QuestItem key={quest.id} quest={quest} onComplete={() => {}} onEditDetails={onEditDetails} onTagClick={onTagClick} />
                ))}
              </AnimatePresence>
            </div>
          )}

          {uncompletedQuests.length === 0 && (
             <div className="text-center py-8 text-gray-500">
                <p>No {activeFilter !== 'all' ? activeFilter : ''} quests here!</p>
                {activeFilter !== 'all' ? (
                  <Button variant="link" size="sm" onClick={() => setActiveFilter('all')}>Show all</Button>
                ) : (
                  <p className="text-xs">Add a new quest above to get started.</p>
                )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
