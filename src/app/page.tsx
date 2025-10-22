'use client';

import React, { useState, useEffect } from 'react';
import {
  collection,
  doc,
  query,
  where,
  getDocs,
} from 'firebase/firestore';
import { useUser, useFirestore, useDoc, useCollection, useMemoFirebase } from '@/firebase';
import {
  addDocumentNonBlocking,
  deleteDocumentNonBlocking,
  updateDocumentNonBlocking,
} from '@/firebase/non-blocking-updates';
import { format, isSameDay, parseISO } from 'date-fns';

import type { Quest, PlayerStats, Alert, QuestType, QuestCategory, Reward } from '@/lib/types';
import Header from '@/components/driftly/Header';
import QuestCalendar from '@/components/driftly/QuestCalendar';
import AiInput from '@/components/driftly/AiInput';
import AiSuggestion from '@/components/driftly/AiSuggestion';
import QuestList from '@/components/driftly/QuestList';
import XpGainToast from '@/components/driftly/XpGainToast';
import ActiveMissions from '@/components/driftly/ActiveMissions';
import { Sparkles } from 'lucide-react';
import AuthGuard from '@/components/auth/AuthGuard';
import { useToast } from '@/hooks/use-toast';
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
import { GenerateSocialPostQuestOutput } from '@/ai/flows/generate-social-post-quest';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import TreatsDrawer from '@/components/driftly/TreatsDrawer';


function AIPlanner() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const userDocRef = useMemoFirebase(() => user ? doc(firestore, 'users', user.uid) : null, [firestore, user]);
  
  const { data: playerStats, isLoading: isPlayerStatsLoading } = useDoc<PlayerStats>(userDocRef, () => {
    // This function provides the initial data only if the document doesn't exist.
    const initialStats: PlayerStats = {
      level: 1,
      xp: 0,
      xpToNext: 100,
      streak: 0,
      todayPoints: 0,
      dailyGoal: 100,
    };
    return initialStats;
  });


  const questsCollectionRef = useMemoFirebase(() => user ? collection(firestore, 'users', user.uid, 'quests') : null, [firestore, user]);
  const allQuestsQuery = useMemoFirebase(() => questsCollectionRef, [questsCollectionRef]);
  const shoppingQuestsQuery = useMemoFirebase(() => questsCollectionRef ? query(questsCollectionRef, where('type', '==', 'shopping')) : null, [questsCollectionRef]);
  
  const alertsCollectionRef = useMemoFirebase(() => user ? collection(firestore, 'users', user.uid, 'alerts') : null, [firestore, user]);
  const { data: alerts, isLoading: isAlertsLoading } = useCollection<Alert>(alertsCollectionRef);

  const rewardsCollectionRef = useMemoFirebase(() => user ? collection(firestore, 'users', user.uid, 'rewards') : null, [firestore, user]);
  const { data: rewards, isLoading: isRewardsLoading } = useCollection<Reward>(rewardsCollectionRef);

  const { data: allQuests, isLoading: isAllQuestsLoading } = useCollection<Quest>(allQuestsQuery);
  const { data: shoppingQuests, isLoading: isShoppingQuestsLoading } = useCollection<Quest>(shoppingQuestsQuery);
  
  const [showCalendar, setShowCalendar] = useState(false);
  const [showXPGain, setShowXPGain] = useState<{show: boolean, xp: number}>({show: false, xp: 0});
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [editingQuest, setEditingQuest] = useState<Quest | null>(null);
  const [questDetails, setQuestDetails] = useState('');
  const [optimisticQuests, setOptimisticQuests] = useState<Quest[]>([]);
  const [showTreatsDrawer, setShowTreatsDrawer] = useState(false);
  const [isDateFilterActive, setIsDateFilterActive] = useState(false);

  useEffect(() => {
    if (optimisticQuests.length > 0 && allQuests) {
      // Create a Set of IDs from the real quests for quick lookups.
      const realQuestIds = new Set(allQuests.map(q => q.id));
  
      // Find optimistic quests that have a matching real quest in the latest data.
      const fulfilledOptimisticQuests = optimisticQuests.filter(oq => 
        allQuests.some(rq => 
          !rq.id.startsWith('optimistic-') && // Ensure it's a real quest
          (oq.title === rq.title && oq.type === rq.type) // Match on some properties
        )
      );
  
      // If we found quests that have been fulfilled, remove them from the optimistic list.
      if (fulfilledOptimisticQuests.length > 0) {
        const fulfilledIds = new Set(fulfilledOptimisticQuests.map(q => q.id));
        setOptimisticQuests(prev => prev.filter(oq => !fulfilledIds.has(oq.id)));
      }
    }
  }, [allQuests, optimisticQuests]);


  const handleUpdateQuestDetails = () => {
    if (editingQuest && user) {
      const questDocRef = doc(firestore, 'users', user.uid, 'quests', editingQuest.id);
      updateDocumentNonBlocking(questDocRef, { description: questDetails });
      toast({
        title: 'Quest Updated',
        description: 'Your quest details have been saved.',
      });
      setEditingQuest(null);
      setQuestDetails('');
    }
  };

  const handleOpenEditDialog = (quest: Quest) => {
    setEditingQuest(quest);
    setQuestDetails(quest.description || '');
  };


  const handleCompleteTask = (questId: string) => {
    if (!user || !playerStats || !allQuests || !firestore) return;
  
    const questToUpdate = allQuests.find(q => q.id === questId);
  
    if (questToUpdate) {
      const questDocRef = doc(firestore, 'users', user.uid, 'quests', questId);
      updateDocumentNonBlocking(questDocRef, { completed: true });
  
      const userDocRef = doc(firestore, 'users', user.uid);
      let newXp = playerStats.xp + questToUpdate.xpReward;
      const newTodayPoints = playerStats.todayPoints + questToUpdate.xpReward;
      let newLevel = playerStats.level;
      let newXpToNext = playerStats.xpToNext;
  
      while (newXp >= newXpToNext) {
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

  const handleCreateQuest = async (
    questTitle: string,
    options: {
      audioDataUri?: string;
      imageUrl?: string;
      aiResult?: GenerateNewQuestOutput;
      socialPostResult?: GenerateSocialPostQuestOutput;
      typeOverride?: QuestType;
      category?: QuestCategory;
    }
  ) => {
    if (!user || !questsCollectionRef) return;
  
    const { audioDataUri, imageUrl, aiResult, socialPostResult, typeOverride, category } = options;
  
    const optimisticId = `optimistic-${Date.now()}`;
    const deadline = isDateFilterActive ? format(selectedDate, 'yyyy-MM-dd') : (aiResult?.deadline ? format(parseISO(aiResult.deadline), 'yyyy-MM-dd') : undefined);
  
    let newQuest: Omit<Quest, 'id'>;
  
    if (socialPostResult) {
      newQuest = {
        title: socialPostResult.title,
        type: 'daily',
        xpReward: 25, // Social posts are worth a bit more
        completed: false,
        userId: user.uid,
        category: 'social',
        script: socialPostResult.script,
        hashtags: socialPostResult.hashtags,
        socialPlatform: socialPostResult.socialPlatform,
        socialPostType: socialPostResult.socialPostType,
        ...(deadline && { deadline }),
      };
      toast({
        title: '📱 Social Post Planned! 📱',
        description: `"${socialPostResult.title}" is ready for creation.`,
      });
    } else if (aiResult) {
      const questDetails = `* ${aiResult.subtasks.join('\n* ')}`;
      newQuest = {
        title: aiResult.questName,
        type: typeOverride || 'daily',
        xpReward: aiResult.experiencePoints,
        description: questDetails,
        completed: false,
        userId: user.uid,
        category: category || 'other',
        ...(deadline && { deadline }),
        ...(imageUrl && { imageUrl }),
      };
      toast({
        title: '✨ AI Quest Generated! ✨',
        description: `"${aiResult.questName}" has been added to ${isDateFilterActive ? format(selectedDate, 'MMMM d') : 'your quests'}.`,
      });
    } else {
      newQuest = {
        title: questTitle,
        type: typeOverride || (audioDataUri ? 'voice' : 'note'),
        xpReward: typeOverride === 'shopping' ? 10 : 15,
        completed: false,
        userId: user.uid,
        category: category || 'personal',
        ...(audioDataUri && { audioDataUri }),
        ...(imageUrl && { imageUrl }),
        ...(!audioDataUri && { description: '' }),
        ...(deadline && { deadline }),
      };
    }
  
    const optimisticQuest = { ...newQuest, id: optimisticId, completed: false } as Quest;
    setOptimisticQuests(prev => [...prev, optimisticQuest]);
  
    await addDocumentNonBlocking(questsCollectionRef, newQuest);
    // After the non-blocking add, we don't immediately remove the optimistic quest.
    // The useEffect hook will handle cleaning it up once the real data arrives from the listener.
  };
  
  const handleDateSelect = (date: Date) => {
    setSelectedDate(date);
    setShowCalendar(false);
    setIsDateFilterActive(true);
  };

  const clearDateFilter = () => {
    setSelectedDate(new Date());
    setIsDateFilterActive(false);
  }

  const handleDeleteAllQuests = async () => {
    if (!user || !firestore) return;
    const questsCollectionRef = collection(firestore, 'users', user.uid, 'quests');
    const querySnapshot = await getDocs(questsCollectionRef);
    querySnapshot.forEach((docSnapshot) => {
      deleteDocumentNonBlocking(doc(questsCollectionRef, docSnapshot.id));
    });
    toast({
      title: 'All quests deleted!',
      description: 'You have a clean slate.',
    });
    setShowDeleteConfirm(false);
  };

  const isLoading = isPlayerStatsLoading || isAllQuestsLoading || isShoppingQuestsLoading || isAlertsLoading || isRewardsLoading;

  if (isLoading || !playerStats) {
     return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-purple-900 via-indigo-900 to-blue-900 p-4 text-white">
        <Sparkles className="h-16 w-16 animate-spin text-purple-400" />
        <p className="mt-4 text-lg">Loading Your Quests...</p>
      </div>
    );
  }
  
  const combinedQuests = [...(allQuests || []), ...optimisticQuests.filter(oq => !allQuests?.some(q => q.title === oq.title))];


  const filteredByDateQuests = isDateFilterActive
    ? combinedQuests.filter(q => q.deadline && isSameDay(new Date(q.deadline), selectedDate))
    : combinedQuests;

  const otherQuests = filteredByDateQuests.filter(q => q.type !== 'shopping');
  const dateFilteredShoppingQuests = isDateFilterActive
    ? shoppingQuests?.filter(q => q.deadline && isSameDay(new Date(q.deadline), selectedDate))
    : shoppingQuests;


  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-indigo-900 to-blue-900 p-4 font-body">
      <div className="relative max-w-md mx-auto bg-gradient-to-b from-gray-900 to-gray-800 rounded-3xl shadow-2xl overflow-hidden border-2 border-purple-500/30">
        
        <XpGainToast show={showXPGain.show} xp={showXPGain.xp} />

        <Header 
          playerStats={playerStats}
          showCalendar={showCalendar}
          onToggleCalendar={() => setShowCalendar(prev => !prev)}
          onDeleteAllQuests={() => setShowDeleteConfirm(true)}
          onShowTreats={() => setShowTreatsDrawer(true)}
          selectedDate={selectedDate}
          isDateFilterActive={isDateFilterActive}
          onClearDateFilter={clearDateFilter}
        />
        <ActiveMissions alerts={alerts || []} />
        
        {showCalendar && (
          <QuestCalendar 
            onClose={() => setShowCalendar(false)}
            selectedDate={selectedDate}
            onDateSelect={handleDateSelect}
          />
        )}
        
        <TreatsDrawer
          isOpen={showTreatsDrawer}
          onClose={() => setShowTreatsDrawer(false)}
          rewards={rewards || []}
          playerStats={playerStats}
        />

        <AiInput onCreateQuest={handleCreateQuest} />
        
        {allQuests && allQuests.length > 0 && <AiSuggestion quests={allQuests} playerStats={playerStats} />}

        <div className="p-4">
          <QuestList 
            title="All Quests"
            quests={otherQuests}
            icon="daily"
            onCompleteTask={handleCompleteTask}
            onEditDetails={handleOpenEditDialog}
            allowFiltering={true}
          />
        </div>
        
        <div className="px-4 pb-4">
          <QuestList 
            title="Shopping Quest"
            quests={dateFilteredShoppingQuests || []}
            icon="shopping"
            onCompleteTask={handleCompleteTask}
            onEditDetails={handleOpenEditDialog}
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

        <AlertDialog open={!!editingQuest} onOpenChange={(open) => !open && setEditingQuest(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Edit Quest Details</AlertDialogTitle>
              <AlertDialogDescription>
                Add or modify the details for your quest. Use bullet points for sub-tasks (e.g., "* Task 1").
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="grid gap-2">
              <Label htmlFor="quest-details">Details</Label>
              <Textarea
                id="quest-details"
                value={questDetails}
                onChange={(e) => setQuestDetails(e.target.value)}
                placeholder="* Buy milk&#10;* Walk the dog"
                rows={5}
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setEditingQuest(null)}>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleUpdateQuestDetails}>Save</AlertDialogAction>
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
