import type { LucideIcon } from 'lucide-react';

export interface PlayerStats {
  level: number;
  xp: number;
  xpToNext: number;
  streak: number;
  todayPoints: number;
  dailyGoal: number;
}

export interface Alert {
  id: string;
  userId: string;
  title: string;
  time: string;
  location?: string;
  type: 'meeting' | 'reminder' | 'deadline';
  urgent: boolean;
  points: number;
}

export interface UpcomingEvent {
  date: string;
  day: string;
  events: number;
  hasDeadline: boolean;
}

export interface Achievement {
  id: string;
  icon: LucideIcon;
  label: string;
  description: string;
  unlocked: boolean;
  color: string;
}

export type QuestType = 'daily' | 'shopping' | 'note' | 'voice';
export type QuestCategory = 'work' | 'chore' | 'social' | 'learning' | 'health' | 'personal' | 'other';


export interface Quest {
  id: string;
  userId: string;
  title: string;
  type: QuestType;
  xpReward: number;
  completed: boolean;
  description?: string;
  deadline?: string;
  audioDataUri?: string;
  category?: QuestCategory;
}
