import { Flame, Target, Trophy, CheckCircle, Star, BrainCircuit, CalendarDays } from 'lucide-react';
import type { Alert, UpcomingEvent, Achievement, Quest } from './types';

export const initialUpcomingEvents: UpcomingEvent[] = [
  { date: "Oct 15", day: "Wed", events: 2, hasDeadline: true },
  { date: "Oct 16", day: "Thu", events: 1, hasDeadline: false },
  { date: "Oct 17", day: "Fri", events: 3, hasDeadline: false },
  { date: "Oct 18", day: "Sat", events: 0, hasDeadline: false },
  { date: "Oct 19", day: "Sun", events: 1, hasDeadline: false }
];

export const allAchievements: Achievement[] = [
    { id: '1', icon: CheckCircle, label: "First Quest", description: "Complete your very first quest.", unlocked: true, color: "text-green-500" },
    { id: '2', icon: Flame, label: "3 Day Streak", description: "Complete at least one quest for 3 days in a row.", unlocked: true, color: "text-orange-500" },
    { id: '3', icon: Star, label: "Level 5", description: "Reach player level 5.", unlocked: false, color: "text-yellow-500" },
    { id: '4', icon: Target, label: "Daily Goal Smasher", description: "Exceed your daily XP goal by 50%.", unlocked: false, color: "text-blue-500" },
    { id: '5', icon: BrainCircuit, label: "AI Collaborator", description: "Generate a quest using AI.", unlocked: true, color: "text-purple-500" },
    { id: '6', icon: Trophy, label: "Quest Master", description: "Complete 25 total quests.", unlocked: false, color: "text-amber-400" },
    { id: '7', icon: CalendarDays, label: "Week Planner", description: "Have at least one quest scheduled for every day of a week.", unlocked: false, color: "text-indigo-400" }
];


export const initialAchievements: Achievement[] = allAchievements.filter(a => a.unlocked).slice(0, 3);


const sampleAudio = "data:audio/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKhAAJ9hY4QoYATwEAAAAAAACfQ3ZzaVRlcm1Vbml0RAAAAAAAAB9DdmVyc2lvblRpbWVMaW5lVHJhY3MajorQ3ZzaVRlcm1Vbml0VGltZWNvZGVTY2FsZQAAAAAAAAAAJu53aWR0aECYgGHIgY5WcnZzaVRlcm1Vbml0RAAAgAAAAB9DdmVyc2lvblRpbWVMaW5lVHJhY3OAAAAAAACAgICAgICAgIA1DdmVyc2lvblRpbWVMaW5lVHJhY3NfQ3ZlcnNpb25UaW1lTGluZVRyYWNrc19MYXN0VHJhY2tJRAAAgICAADdDdmVyc2lvblRpbWVMaW5lVHJhY3tzX0N2ZXJzaW9uVGltZUxpbmVUcmFja3NfTGFzdFRyYWNrSUQAgIAAADhDdmVyc2lvblRpbWVMaW5lVHJhY3tzX0N2ZXJzaW9uVGltZUxpbmVUcmFja3NfTGFzdFRyYWNrSUQAAAAAAAAAOCdDdmVyc2lvblRpbWVMaW5lVHJhY3tzX0N2ZXJzaW9uVGltZUxpbmVUcmFja3NfTGFzdFRyYWNrSUQAgICAADY2Q3ZlcnNpb25UaW1lTGluZVRyYWNrc19DdmVyc2lvblRpbWVMaW5lVHJhY2tzX0xhc3RUcmFja0lEAG23vViLgQCGk3ZpZGVvQ المستقرة compressureLevelGAA"

export const initialDailyQuests: Omit<Quest, 'id' | 'userId'>[] = [
  {
    title: 'Finalize presentation slides',
    type: 'daily',
    xpReward: 15,
    description: 'Finish up the slides for the Q3 review.',
    completed: false,
  },
  {
    title: 'Record voice memo for project idea',
    type: 'voice',
    xpReward: 20,
    description: 'Dictate thoughts on the new marketing campaign.',
    completed: false,
    audioDataUri: sampleAudio,
  }
];

export const initialShoppingQuests: Omit<Quest, 'id' | 'userId'>[] = [
  {
    title: 'Buy milk, eggs, and bread',
    type: 'shopping',
    xpReward: 10,
    description: 'Weekly grocery run.',
    completed: false,
  }
];

export const initialAlerts: Omit<Alert, 'id' | 'userId'>[] = [
  { title: "Team meeting", time: "2:00 PM", location: "Conference Room A", type: "meeting", urgent: false, points: 15 },
  { title: "Pick up groceries", time: "5:30 PM", type: "reminder", urgent: false, points: 10 },
  { title: "Project deadline", time: "11:59 PM", type: "deadline", urgent: true, points: 50 }
];
