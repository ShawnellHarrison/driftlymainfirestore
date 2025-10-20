import { Flame, Target, Trophy, CheckCircle, Star, BrainCircuit, CalendarDays } from 'lucide-react';
import type { Alert, Achievement, Quest } from './types';

export const allAchievements: Omit<Achievement, 'unlocked'>[] = [
    { id: '1', icon: CheckCircle, label: "First Quest", description: "Complete your very first quest.", color: "text-green-500" },
    { id: '2', icon: Flame, label: "3 Day Streak", description: "Complete at least one quest for 3 days in a row.", color: "text-orange-500" },
    { id: '3', icon: Star, label: "Level 5", description: "Reach player level 5.", color: "text-yellow-500" },
    { id: '4', icon: Target, label: "Daily Goal Smasher", description: "Exceed your daily XP goal by 50%.", color: "text-blue-500" },
    { id: '5', icon: BrainCircuit, label: "AI Collaborator", description: "Generate a quest using AI.", color: "text-purple-500" },
    { id: '6', icon: Trophy, label: "Quest Master", description: "Complete 25 total quests.", color: "text-amber-400" },
    { id: '7', icon: CalendarDays, label: "Week Planner", description: "Have at least one quest scheduled for every day of a week.", color: "text-indigo-400" }
];

export const initialAlerts: Omit<Alert, 'id' | 'userId'>[] = [
  { title: "Team meeting", time: "2:00 PM", location: "Conference Room A", type: "meeting", urgent: false, points: 15 },
  { title: "Pick up groceries", time: "5:30 PM", type: "reminder", urgent: false, points: 10 },
  { title: "Project deadline", time: "11:59 PM", type: "deadline", urgent: true, points: 50 }
];
