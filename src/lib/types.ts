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
export type QuestCategory = 'project' | 'writing' | 'social' | 'learning' | 'health' | 'personal' | 'other';

export interface ProjectSection {
  title: string;
  content: string;
}

export interface Quest {
  id: string;
  userId: string;
  title: string;
  type: QuestType;
  xpReward: number;
  completed: boolean;
  shared?: boolean;
  description?: string;
  deadline?: string;
  scheduledFor?: string;
  audioDataUri?: string;
  imageUrl?: string;
  category?: QuestCategory;
  writingId?: string;
  tags?: string[];
  // Project
  projectName?: string;
  priority?: 'low' | 'medium' | 'high';
  estimatedTime?: string;
  relatedContact?: string;
  project_sections?: ProjectSection[];
  // Personal (Home)
  location?: string;
  recurring?: 'daily' | 'weekly' | 'monthly';
  shoppingList?: { name: string; completed: boolean }[];
  // Social
  eventName?: string;
  eventDateTime?: string;
  peopleInvolved?: string[];
  rsvpStatus?: string;
  socialPlatform?: 'TikTok' | 'Instagram' | 'Twitter' | 'YouTube' | 'Other';
  socialPostType?: 'short-form video' | 'image post' | 'text post' | 'story';
  script?: string;
  hashtags?: string[];
  // Learning
  skill?: string;
  resourceName?: string;
  progressTracker?: string;
  timeCommitment?: string;
  relatedMaterials?: string[];
  // Health
  healthType?: 'exercise' | 'appointment' | 'mental health' | 'nutrition';
  frequency?: string;
  duration?: string;
  doctorName?: string;
  metrics?: string;
  // Personal
  goalType?: string;
  resourcesRequired?: string;
  progressNotes?: string;
}

export interface Reward {
  id: string;
  userId: string;
  name: string;
  type: 'Coffee' | 'Snack' | 'Activity' | 'Shopping' | 'Other';
  location?: string;
  cost?: number;
  unlocked: boolean;
  claimed: boolean;
  unlockCondition?: 'dailyGoal' | 'streakMilestone' | 'questCompletion';
}

export type WritingCategory = 'Chapter' | 'Screenplay' | 'Idea';

export interface Writing {
  id: string;
  userId: string;
  title: string;
  content: string;
  category: WritingCategory;
  audioDataUri?: string;
  createdAt: string; 
}
