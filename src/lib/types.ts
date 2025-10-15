import type { LucideIcon } from 'lucide-react';

export interface PlayerStats {
  level: number;
  xp: number;
  xpToNext: number;
  streak: number;
  todayPoints: number;
  dailyGoal: number;
  rank?: string;
}

export interface Alert {
  id: number;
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
  icon: LucideIcon;
  label: string;
  color: string;
}

export type QuestType = 'note' | 'voice' | 'shopping';

export interface Quest {
  id: string;
  userId: string;
  title: string;
  type: QuestType;
  xp: number;
  details: string;
  completed: boolean;
  color: 'purple' | 'green' | 'emerald';
  audioDataUri?: string;
}
