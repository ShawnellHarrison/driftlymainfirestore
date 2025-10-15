import { Flame, Target, Trophy } from 'lucide-react';
import type { PlayerStats, Alert, UpcomingEvent, Achievement, Quest } from './types';

export const initialPlayerStats: PlayerStats = {
  level: 12,
  xp: 2450,
  xpToNext: 3000,
  streak: 5,
  todayPoints: 85,
  dailyGoal: 100,
};

export const initialAlerts: Alert[] = [
  { id: 1, title: "Team meeting", time: "2:00 PM", location: "Conference Room A", type: "meeting", urgent: false, points: 15 },
  { id: 2, title: "Pick up groceries", time: "5:30 PM", type: "reminder", urgent: false, points: 10 },
  { id: 3, title: "Project deadline", time: "11:59 PM", type: "deadline", urgent: true, points: 50 }
];

export const initialUpcomingEvents: UpcomingEvent[] = [
  { date: "Oct 15", day: "Wed", events: 2, hasDeadline: true },
  { date: "Oct 16", day: "Thu", events: 1, hasDeadline: false },
  { date: "Oct 17", day: "Fri", events: 3, hasDeadline: false },
  { date: "Oct 18", day: "Sat", events: 0, hasDeadline: false },
  { date: "Oct 19", day: "Sun", events: 1, hasDeadline: false }
];

export const initialAchievements: Achievement[] = [
  { icon: Flame, label: "5 Day Streak", color: "text-orange-500" },
  { icon: Target, label: "90% Complete", color: "text-blue-500" },
  { icon: Trophy, label: "Speed Demon", color: "text-yellow-500" }
];

// This is a sample audio file encoded as a data URI.
// In a real application, you would record the audio from the user's microphone.
const sampleAudio = "data:audio/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKhAAJ9hY4QoYATwEAAAAAAACfQ3ZzaVRlcm1Vbml0RAAAAAAAAB9DdmVyc2lvblRpbWVMaW5lVHJhY3MajorQ3ZzaVRlcm1Vbml0VGltZWNvZGVTY2FsZQAAAAAAAAAAJu53aWR0aECYgGHIgY5WcnZzaVRlcm1Vbml0RAAAgAAAAB9DdmVyc2lvblRpbWVMaW5lVHJhY3OAAAAAAACAgICAgICAgIA1DdmVyc2lvblRpbWVMaW5lVHJhY3NfQ3ZlcnNpb25UaW1lTGluZVRyYWNrc19MYXN0VHJhY2tJRAAAgICAADdDdmVyc2lvblRpbWVMaW5lVHJhY3tzX0N2ZXJzaW9uVGltZUxpbmVUcmFja3NfTGFzdFRyYWNrSUQAgIAAADhDdmVyc2lvblRpbWVMaW5lVHJhY3tzX0N2ZXJzaW9uVGltZUxpbmVUcmFja3NfTGFzdFRyYWNrSUQAAAAAAAAAOCdDdmVyc2lvblRpbWVMaW5lVHJhY3tzX0N2ZXJzaW9uVGltZUxpbmVUcmFja3NfTGFzdFRyYWNrSUQAgICAADY2Q3ZlcnNpb25UaW1lTGluZVRyYWNrc19DdmVyc2lvblRpbWVMaW5lVHJhY2tzX0xhc3RUcmFja0lEAG23vViLgQCGk3ZpZGVvQ المستقرة compressureLevelGAA"

export const initialDailyQuests: Quest[] = [
  {
    id: 'dq1',
    title: 'Finalize presentation slides',
    type: 'note',
    xp: 15,
    details: 'Note quest • No time limit',
    completed: false,
    color: 'purple',
    userId: ''
  },
  {
    id: 'dq2',
    title: 'Record voice memo for project idea',
    type: 'voice',
    xp: 20,
    details: 'Voice Quest',
    completed: false,
    color: 'green',
    audioDataUri: sampleAudio,
    userId: ''
  }
];

export const initialShoppingQuests: Quest[] = [
  {
    id: 'sq1',
    title: 'Buy milk, eggs, and bread',
    type: 'shopping',
    xp: 10,
    details: 'Shopping item detected',
    completed: false,
    color: 'emerald',
    userId: ''
  }
];
