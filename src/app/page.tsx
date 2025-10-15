'use client';

import React, { useState, useEffect } from 'react';
import {
  collection,
  doc,
  query,
  where,
  getDocs,
} from 'firebase/firestore';
import { useUser, useFirestore, useDoc, useCollection, useMemoFirebase, addDocumentNonBlocking, updateDocumentNonBlocking, setDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';

import { initialUpcomingEvents, initialAchievements, initialAlerts } from '@/lib/data';
import type { Quest, PlayerStats, Alert, QuestType } from '@/lib/types';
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { GenerateNewQuestOutput } from '@/ai/flows/generate-new-quest';


function AIPlanner() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const userDocRef = useMemoFirebase(() => user ? doc(firestore, 'users', user.uid) : null, [firestore, user]);
  const { data: playerStats, isLoading: isPlayerStatsLoading } = useDoc<PlayerStats>(userDocRef);

  const questsCollectionRef = useMemoFirebase(() => user ? collection(firestore, 'users', user.uid, 'quests') : null, [firestore, user]);
  const dailyQuestsQuery = useMemoFirebase(() => questsCollectionRef ? query(questsCollectionRef, where('type', 'in', ['note', 'voice', 'daily'])) : null, [questsCollectionRef]);
  const shoppingQuestsQuery = useMemoFirebase(() => questsCollectionRef ? query(questsCollectionRef, where('type', '==', 'shopping')) : null, [questsCollectionRef]);
  
  const alertsCollectionRef = useMemoFirebase(() => user ? collection(firestore, 'users', user.uid, 'alerts') : null, [firestore, user]);
  const { data: alerts, isLoading: isAlertsLoading } = useCollection<Alert>(alertsCollectionRef);

  const { data: dailyQuests, isLoading: isDailyQuestsLoading } = useCollection<Quest>(dailyQuestsQuery);
  const { data: shoppingQuests, isLoading: isShoppingQuestsLoading } = useCollection<Quest>(shoppingQuestsQuery);
  
  const [showCalendar, setShowCalendar] = useState(false);
  const [showXPGain, setShowXPGain] = useState<{show: boolean, xp: number}>({show: false, xp: 0});
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);


  const [selectedDate, setSelectedDate] = useState<string | null>(initialUpcomingEvents[0]?.date || null);
  const [selectedDay, setSelectedDay] = useState<string | null>(initialUpcomingEvents[0]?.day || null);

  useEffect(() => {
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

      const userQuestsRef = collection(firestore, 'users', user.uid, 'quests');
      [...initialDailyQuests, ...initialShoppingQuests].forEach(quest => {
        const { ...questData } = quest; 
        addDocumentNonBlocking(userQuestsRef, { ...questData, userId: user.uid });
      });

      const userAlertsRef = collection(firestore, 'users', user.uid, 'alerts');
      initialAlerts.forEach(alert => {
        addDocumentNonBlocking(userAlertsRef, { ...alert, userId: user.uid });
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
      let newXp = playerStats.xp + questToUpdate.xpReward;
      const newTodayPoints = playerStats.todayPoints + questToUpdate.xpReward;
      let newLevel = playerStats.level;
      let newXpToNext = playerStats.xpToNext;
  
      if (newXp >= newXpToNext) {
        newLevel += 1;
        newXp = newXp - newXpToNext; 
        newXpToNext = Math.floor(newXpToNext * 1.5); 
  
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
  
      setShowXPGain({show: true, xp: questToUpdate.xpReward});
      setTimeout(() => setShowXPGain({show: false, xp: 0}), 2000);
    }
  };

  const handleCreateQuest = (questTitle: string, audioDataUri?: string, aiResult?: GenerateNewQuestOutput, typeOverride?: QuestType) => {
    if (!user || !questsCollectionRef) return;
    
    let newQuest: Omit<Quest, 'id'>;

    if (aiResult) {
      const questDetails = `Subtasks: ${aiResult.subtasks.join(', ')}. Difficulty: ${aiResult.difficulty}.`;
      newQuest = {
        title: aiResult.questName,
        type: typeOverride || 'daily',
        xpReward: aiResult.experiencePoints,
        description: questDetails,
        deadline: aiResult.deadline,
        completed: false,
        userId: user.uid,
      };
      toast({
        title: '✨ AI Quest Generated! ✨',
        description: `"${aiResult.questName}" has been added.`,
      });
    } else {
      newQuest = {
        title: questTitle,
        type: typeOverride || (audioDataUri ? 'voice' : 'note'),
        xpReward: typeOverride === 'shopping' ? 10 : 25,
        description: audioDataUri ? 'Voice Quest' : 'Newly created quest',
        completed: false,
        userId: user.uid,
      };
      if (audioDataUri) {
        newQuest.audioDataUri = audioDataUri;
      }
    }

    addDocumentNonBlocking(questsCollectionRef, newQuest);
  };
  
  const handleDateSelect = (date: string, day: string) => {
    setSelectedDate(date);
    setSelectedDay(day);
  };

  const handleDeleteAllQuests = async () => {
    if (!questsCollectionRef) return;
    const querySnapshot = await getDocs(questsCollectionRef);
    querySnapshot.forEach((doc) => {
      deleteDocumentNonBlocking(doc.ref);
    });
    toast({
      title: 'All quests deleted!',
      description: 'You have a clean slate.',
    });
    setShowDeleteConfirm(false);
  };

  const isLoading = isPlayerStatsLoading || isDailyQuestsLoading || isShoppingQuestsLoading || isAlertsLoading;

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
          onDeleteAllQuests={() => setShowDeleteConfirm(true)}
        />
        <ActiveMissions alerts={alerts || []} />
        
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
        
        {allQuests.length > 0 && <AiSuggestion quests={allQuests} playerStats={playerStats} />}

        <div className="p-4">
          <QuestList 
            title="Daily Quests"
            quests={dailyQuests || []}
            icon="daily"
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

        <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete all of your quests.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteAllQuests}>Continue</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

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
