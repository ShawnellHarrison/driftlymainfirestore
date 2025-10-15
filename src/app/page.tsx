'use client';

import React, { useState, useEffect } from 'react';
import {
  collection,
  doc,
  query,
  where,
} from 'firebase/firestore';
import { useUser, useFirestore, useDoc, useCollection, useMemoFirebase, addDocumentNonBlocking, updateDocumentNonBlocking, setDocumentNonBlocking } from '@/firebase';

import { initialAlerts, initialUpcomingEvents, initialAchievements } from '@/lib/data';
import type { Quest, PlayerStats } from '@/lib/types';
import Header from '@/components/driftly/Header';
import AchievementsBar from '@/components/driftly/AchievementsBar';
import QuestCalendar from '@/components/driftly/QuestCalendar';
import AiInput from '@/components/driftly/AiInput';
import AiSuggestion from '@/components/driftly/AiSuggestion';
import QuestList from '@/components/driftly/QuestList';
import XpGainToast from '@/components/driftly/XpGainToast';
import ActiveMissions from '@/components/driftly/ActiveMissions';
import { Sparkles } from 'lucide-react';
import AuthGuard from '@/components/auth/AuthGuard';
import { useToast } from '@/hooks/use-toast';
import { initialDailyQuests, initialShoppingQuests } from '@/lib/data';
import AiQuestGenerator from '@/components/driftly/AiQuestGenerator';


function AIPlanner() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const userDocRef = useMemoFirebase(() => user ? doc(firestore, 'users', user.uid) : null, [firestore, user]);
  const { data: playerStats, isLoading: isPlayerStatsLoading } = useDoc<PlayerStats>(userDocRef);

  const questsCollectionRef = useMemoFirebase(() => user ? collection(firestore, 'users', user.uid, 'quests') : null, [firestore, user]);
  const dailyQuestsQuery = useMemoFirebase(() => questsCollectionRef ? query(questsCollectionRef, where('type', 'in', ['note', 'voice'])) : null, [questsCollectionRef]);
  const shoppingQuestsQuery = useMemoFirebase(() => questsCollectionRef ? query(questsCollectionRef, where('type', '==', 'shopping')) : null, [questsCollectionRef]);

  const { data: dailyQuests, isLoading: isDailyQuestsLoading } = useCollection<Quest>(dailyQuestsQuery);
  const { data: shoppingQuests, isLoading: isShoppingQuestsLoading } = useCollection<Quest>(shoppingQuestsQuery);
  
  const [showCalendar, setShowCalendar] = useState(false);
  const [showXPGain, setShowXPGain] = useState<{show: boolean, xp: number}>({show: false, xp: 0});

  const [selectedDate, setSelectedDate] = useState<string | null>(initialUpcomingEvents[0]?.date || null);
  const [selectedDay, setSelectedDay] = useState<string | null>(initialUpcomingEvents[0]?.day || null);

  useEffect(() => {
    // When the user is loaded and the player stats have been checked,
    // if the playerStats don't exist, it means it's a new user.
    // So, we create their initial data.
    if (user && !isPlayerStatsLoading && !playerStats) {
      const newUserDocRef = doc(firestore, 'users', user.uid);
      const initialStats: Omit<PlayerStats, 'rank'> = {
        level: 1,
        xp: 0,
        xpToNext: 100,
        streak: 0,
        todayPoints: 0,
        dailyGoal: 100,
      };
      setDocumentNonBlocking(newUserDocRef, initialStats, { merge: true });

      // Create initial quests for the new user
      const userQuestsRef = collection(firestore, 'users', user.uid, 'quests');
      [...initialDailyQuests, ...initialShoppingQuests].forEach(quest => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { id, ...questData } = quest; // remove the static id
        addDocumentNonBlocking(userQuestsRef, { ...questData, userId: user.uid });
      });
    }
  }, [user, playerStats, isPlayerStatsLoading, firestore]);

  const handleCompleteTask = (questId: string) => {
    if (!user || !playerStats) return;
  
    const allQuests = [...(dailyQuests || []), ...(shoppingQuests || [])];
    const questToUpdate = allQuests.find(q => q.id === questId);
  
    if (questToUpdate) {
      const questDocRef = doc(firestore, 'users', user.uid, 'quests', questId);
      updateDocumentNonBlocking(questDocRef, { completed: true });
  
      const userDocRef = doc(firestore, 'users', user.uid);
      let newXp = playerStats.xp + questToUpdate.xp;
      const newTodayPoints = playerStats.todayPoints + questToUpdate.xp;
      let newLevel = playerStats.level;
      let newXpToNext = playerStats.xpToNext;
  
      if (newXp >= newXpToNext) {
        newLevel += 1;
        newXp = newXp - newXpToNext; // Carry over remaining XP
        newXpToNext = Math.floor(newXpToNext * 1.5); // Increase XP for next level
  
        toast({
          title: '🎉 Level Up! 🎉',
          description: `You've reached Level ${newLevel}!`,
        });
      }
  
      updateDocumentNonBlocking(userDocRef, { 
        xp: newXp, 
        todayPoints: newTodayPoints,
        level: newLevel,
        xpToNext: newXpToNext,
      });
  
      setShowXPGain({show: true, xp: questToUpdate.xp});
      setTimeout(() => setShowXPGain({show: false, xp: 0}), 2000);
    }
  };

  const handleCreateQuest = (questIdea: string, audioDataUri?: string) => {
    if (!user || !questsCollectionRef) return;
    
    const newQuest: Omit<Quest, 'id' | 'xp' | 'details' | 'color'> & {xp: number, details: string, color: 'purple' | 'green'} = {
      title: questIdea,
      type: audioDataUri ? 'voice' : 'note',
      xp: 25,
      details: audioDataUri ? 'Voice Quest' : 'Newly created quest',
      completed: false,
      color: audioDataUri ? 'green' : 'purple',
      audioDataUri: audioDataUri,
      userId: user.uid,
    };
    addDocumentNonBlocking(questsCollectionRef, newQuest);
  };
  
  const handleDateSelect = (date: string, day: string) => {
    setSelectedDate(date);
    setSelectedDay(day);
  };

  const isLoading = isPlayerStatsLoading || isDailyQuestsLoading || isShoppingQuestsLoading;

  if (isLoading || !playerStats) {
     return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-purple-900 via-indigo-900 to-blue-900 p-4 text-white">
        <Sparkles className="h-16 w-16 animate-spin text-purple-400" />
        <p className="mt-4 text-lg">Loading Your Quests...</p>
      </div>
    );
  }

  const allQuests = [...(dailyQuests || []), ...(shoppingQuests || [])];

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-indigo-900 to-blue-900 p-4 font-body">
      <div className="relative max-w-md mx-auto bg-gradient-to-b from-gray-900 to-gray-800 rounded-3xl shadow-2xl overflow-hidden border-2 border-purple-500/30">
        
        <XpGainToast show={showXPGain.show} xp={showXPGain.xp} />

        <Header 
          playerStats={playerStats}
          showCalendar={showCalendar}
          onToggleCalendar={() => setShowCalendar(prev => !prev)}
          selectedDate={selectedDate}
          selectedDay={selectedDay}
        />
        <ActiveMissions alerts={initialAlerts} />
        
        <AchievementsBar achievements={initialAchievements} />

        {showCalendar && (
          <QuestCalendar 
            upcomingEvents={initialUpcomingEvents}
            onClose={() => setShowCalendar(false)}
            selectedDate={selectedDate}
            onDateSelect={handleDateSelect}
          />
        )}

        <AiInput onCreateQuest={handleCreateQuest} />
        
        <AiQuestGenerator onCreateQuest={handleCreateQuest} />

        {allQuests.length > 0 && <AiSuggestion quests={allQuests} playerStats={playerStats} />}

        <div className="p-4">
          <QuestList 
            title="Daily Quests"
            quests={dailyQuests || []}
            icon="target"
            onCompleteTask={handleCompleteTask}
          />
        </div>
        
        <div className="px-4 pb-4">
          <QuestList 
            title="Shopping Quest"
            quests={shoppingQuests || []}
            icon="shopping"
            onCompleteTask={handleCompleteTask}
          />
        </div>
        
        <footer className="p-4 bg-gradient-to-r from-gray-900 to-gray-800 border-t border-gray-700">
          <div className="flex items-center justify-center gap-2 text-sm text-gray-400">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span>AI Quest Master is watching</span>
          </div>
        </footer>

      </div>
    </div>
  );
}

export default function AIPlannerPage() {
  return (
    <AuthGuard>
      <AIPlanner />
    </AuthGuard>
  )
}
