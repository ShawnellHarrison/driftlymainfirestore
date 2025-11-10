'use client';

import React, { useState, useEffect } from 'react';
import {
  collection,
  doc,
  query,
  where,
  getDocs,
  arrayUnion,
  orderBy
} from 'firebase/firestore';
import { useUser, useFirestore, useDoc, useCollection, useMemoFirebase } from '@/firebase';
import {
  addDocumentNonBlocking,
  deleteDocumentNonBlocking,
  updateDocumentNonBlocking,
} from '@/firebase/non-blocking-updates';
import { format, isSameDay, parseISO, isAfter, startOfToday } from 'date-fns';

import type { Quest, PlayerStats, Alert, QuestType, QuestCategory, Reward, Writing } from '@/lib/types';
import Header from '@/components/driftly/Header';
import QuestCalendar from '@/components/driftly/QuestCalendar';
import AiInput from '@/components/driftly/AiInput';
import AiSuggestion from '@/components/driftly/AiSuggestion';
import QuestList from '@/components/driftly/QuestList';
import XpGainToast from '@/components/driftly/XpGainToast';
import ActiveMissions from '@/components/driftly/ActiveMissions';
import { Sparkles, X, Tag as TagIcon } from 'lucide-react';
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
import { GenerateSocialStrategyQuestOutput } from '@/ai/flows/generate-social-strategy-quest';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import TreatsDrawer from '@/components/driftly/TreatsDrawer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';


function AIPlanner() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const userDocRef = useMemoFirebase(() => user ? doc(firestore, 'users', user.uid) : null, [firestore, user]);
  
  const initialStats: PlayerStats = {
    level: 1,
    xp: 0,
    xpToNext: 100,
    streak: 0,
    todayPoints: 0,
    dailyGoal: 100,
  };
  const { data: playerStatsData, isLoading: isPlayerStatsLoading } = useDoc<PlayerStats>(userDocRef);
  const playerStats = playerStatsData || initialStats;


  const questsCollectionRef = useMemoFirebase(() => user ? collection(firestore, 'users', user.uid, 'quests') : null, [firestore, user]);
  const allQuestsQuery = useMemoFirebase(() => questsCollectionRef, [questsCollectionRef]);
  
  const alertsCollectionRef = useMemoFirebase(() => user ? collection(firestore, 'users', user.uid, 'alerts') : null, [firestore, user]);
  const { data: alerts, isLoading: isAlertsLoading } = useCollection<Alert>(alertsCollectionRef);

  const rewardsCollectionRef = useMemoFirebase(() => user ? collection(firestore, 'users', user.uid, 'rewards') : null, [firestore, user]);
  const { data: rewards, isLoading: isRewardsLoading } = useCollection<Reward>(rewardsCollectionRef);

  const writingsCollectionRef = useMemoFirebase(() => user ? collection(firestore, 'users', user.uid, 'writing') : null, [firestore, user]);
  const writingsQuery = useMemoFirebase(() => writingsCollectionRef ? query(writingsCollectionRef, orderBy('createdAt', 'desc')) : null, [writingsCollectionRef]);
  const { data: writings, isLoading: isWritingsLoading } = useCollection<Writing>(writingsQuery);

  const { data: allQuests, isLoading: isAllQuestsLoading } = useCollection<Quest>(allQuestsQuery);
  
  const [showCalendar, setShowCalendar] = useState(false);
  const [showXPGain, setShowXPGain] = useState<{show: boolean, xp: number}>({show: false, xp: 0});
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [editingQuest, setEditingQuest] = useState<Quest | null>(null);
  const [questDetails, setQuestDetails] = useState('');
  const [shoppingList, setShoppingList] = useState<{name: string, completed: boolean}[]>([]);
  const [newShoppingItem, setNewShoppingItem] = useState('');
  const [questTags, setQuestTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');
  const [showTreatsDrawer, setShowTreatsDrawer] = useState(false);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [prefilledQuest, setPrefilledQuest] = useState<string>('');


  useEffect(() => {
    setSelectedDate(new Date());
  }, []);

  const handleAddQuestInCategory = (category: QuestCategory) => {
    const categoryName = category.charAt(0).toUpperCase() + category.slice(1);
    setPrefilledQuest(`New ${categoryName} quest: `);
  }

  const handleUpdateQuestDetails = () => {
    if (editingQuest && user) {
      const questDocRef = doc(firestore, 'users', user.uid, 'quests', editingQuest.id);
      
      const updatePayload: {description?: string; shoppingList?: {name: string, completed: boolean}[], tags?: string[]} = {};
      updatePayload.tags = questTags;

      if (editingQuest.type === 'shopping') {
        updatePayload.shoppingList = shoppingList;
      } else {
        updatePayload.description = questDetails;
      }

      updateDocumentNonBlocking(questDocRef, updatePayload);
      toast({
        title: 'Quest Updated',
        description: 'Your quest details have been saved.',
      });
      setEditingQuest(null);
      setQuestDetails('');
      setShoppingList([]);
      setNewShoppingItem('');
      setQuestTags([]);
      setNewTag('');
    }
  };

  const handleOpenEditDialog = (quest: Quest) => {
    setEditingQuest(quest);
    if (quest.type === 'shopping') {
        setShoppingList(quest.shoppingList || []);
    } else {
        setQuestDetails(quest.description || '');
    }
    setQuestTags(quest.tags || []);
  };

  const handleAddShoppingItem = () => {
    if (newShoppingItem.trim()) {
      setShoppingList([...shoppingList, { name: newShoppingItem.trim(), completed: false }]);
      setNewShoppingItem('');
    }
  };

  const handleToggleShoppingItem = (index: number) => {
    const newList = [...shoppingList];
    newList[index].completed = !newList[index].completed;
    setShoppingList(newList);
  };

  const handleRemoveShoppingItem = (index: number) => {
    setShoppingList(shoppingList.filter((_, i) => i !== index));
  };
  
  const handleAddTag = () => {
    if (newTag.trim() && !questTags.includes(newTag.trim())) {
      setQuestTags([...questTags, newTag.trim()]);
      setNewTag('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setQuestTags(questTags.filter(tag => tag !== tagToRemove));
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

  const handleScheduleQuest = (quest: Quest, dates: Date[]) => {
    if (!user || !questsCollectionRef) return;
  
    dates.forEach(date => {
      const scheduledFor = format(date, 'yyyy-MM-dd');
      // Create a new quest object, but remove the ID to let Firestore generate a new one.
      const { id, ...questData } = quest;
      
      const newQuest: Omit<Quest, 'id'> = {
        ...questData,
        userId: user.uid,
        scheduledFor,
        completed: false, // Ensure the new instance is not completed
      };
      
      addDocumentNonBlocking(questsCollectionRef, newQuest);
    });
  
    toast({
      title: 'Quest Scheduled!',
      description: `"${quest.title}" has been added to ${dates.length} day(s).`,
    });
  };

  const handleCreateQuest = async (
    questTitle: string,
    options: {
      audioDataUri?: string;
      imageUrl?: string;
      aiResult?: GenerateNewQuestOutput;
      socialStrategyResult?: GenerateSocialStrategyQuestOutput;
      typeOverride?: QuestType;
      category?: QuestCategory;
    }
  ) => {
    if (!user || !questsCollectionRef || !selectedDate) return;
  
    const { audioDataUri, imageUrl, aiResult, socialStrategyResult, typeOverride, category } = options;
  
    const baseDate = aiResult?.deadline ? parseISO(aiResult.deadline) : selectedDate;
    const scheduledFor = format(baseDate, 'yyyy-MM-dd');

  
    let newQuest: Omit<Quest, 'id'>;
  
    if (socialStrategyResult) {
      const { campaignTitle, contentPillars, postIdeas, postingSchedule, hashtags, experiencePoints } = socialStrategyResult;
      const strategyDetails = `**Content Pillars:**\n* ${contentPillars.join('\n* ')}\n\n**Post Ideas:**\n* ${postIdeas.join('\n* ')}\n\n**Schedule:** ${postingSchedule}`;
      
      newQuest = {
        title: campaignTitle,
        type: 'daily',
        xpReward: experiencePoints,
        completed: false,
        userId: user.uid,
        category: 'social',
        description: strategyDetails,
        hashtags: hashtags,
        socialPostType: 'story', // Using story as a general bucket for a campaign
      };
      toast({
        title: '📱 Social Strategy Planned! 📱',
        description: `"${campaignTitle}" is ready for execution.`,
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
        scheduledFor: scheduledFor,
        ...(imageUrl && { imageUrl }),
      };
      toast({
        title: '✨ AI Quest Generated! ✨',
        description: `"${aiResult.questName}" has been added to ${format(selectedDate, 'MMMM d')}.`,
      });
    } else {
      newQuest = {
        title: questTitle,
        type: typeOverride || (audioDataUri ? 'voice' : 'note'),
        xpReward: typeOverride === 'shopping' ? 15 : 20,
        completed: false,
        userId: user.uid,
        category: category || 'personal',
        description: '',
        scheduledFor: scheduledFor,
        ...(typeOverride === 'shopping' && { shoppingList: [{name: questTitle, completed: false}] }),
        ...(audioDataUri && { audioDataUri }),
        ...(imageUrl && { imageUrl }),
      };
    }
  
    addDocumentNonBlocking(questsCollectionRef, newQuest);
    setPrefilledQuest('');
  };
  
  const handleDateSelect = (date: Date) => {
    setSelectedDate(date);
    setShowCalendar(false);
  };

  const clearDateFilter = () => {
    setSelectedDate(new Date());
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

  const isLoading = isPlayerStatsLoading || isAllQuestsLoading || isAlertsLoading || isRewardsLoading || isWritingsLoading || !selectedDate;

  if (isLoading) {
     return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-purple-900 via-indigo-900 to-blue-900 p-4 text-white">
        <Sparkles className="h-16 w-16 animate-spin text-purple-400" />
        <p className="mt-4 text-lg">Loading Your Quests...</p>
      </div>
    );
  }
  
  const combinedQuests = allQuests || [];

  const safeIsSameDay = (dateLeft: Date, dateRight: Date) => {
    try {
      return isSameDay(dateLeft, dateRight);
    } catch (error) {
      return false;
    }
  };

  const getQuestDate = (quest: Quest): Date | null => {
      const dateToParse = quest.scheduledFor || quest.deadline;
      if (!dateToParse) return null;
      try {
        // Handle ISO strings with 'Z' and without for flexibility
        const questDate = dateToParse.endsWith('Z') ? parseISO(dateToParse) : new Date(dateToParse + 'T00:00:00');
        return questDate;
      } catch {
        return null;
      }
  }
  
  const questsFilteredByTag = activeTag
    ? combinedQuests.filter(q => q.tags?.includes(activeTag))
    : combinedQuests;

  const questsForSelectedDate = questsFilteredByTag.filter(q => {
    const questDate = getQuestDate(q);
    return questDate && selectedDate && safeIsSameDay(questDate, selectedDate);
  });
  
  const upcomingQuests = questsFilteredByTag
    .filter(q => {
        const questDate = getQuestDate(q);
        return questDate && selectedDate && isAfter(questDate, selectedDate);
    })
    .sort((a, b) => {
        const dateA = getQuestDate(a);
        const dateB = getQuestDate(b);
        if (!dateA) return 1;
        if (!dateB) return -1;
        return dateA.getTime() - dateB.getTime();
    });

  const otherQuests = questsForSelectedDate.filter(q => q.type !== 'shopping');
  const shoppingQuestsForSelectedDate = questsForSelectedDate.filter(q => q.type === 'shopping');


  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-indigo-900 to-blue-900 p-4 font-body">
      <div className="relative max-w-md mx-auto bg-gradient-to-b from-gray-900 to-gray-800 rounded-3xl shadow-2xl overflow-hidden border-2 border-purple-500/30">
        
        <XpGainToast show={showXPGain.show} xp={showXPGain.xp} />

        <Header 
          playerStats={playerStats}
          writings={writings || []}
          showCalendar={showCalendar}
          onToggleCalendar={() => setShowCalendar(prev => !prev)}
          onDeleteAllQuests={() => setShowDeleteConfirm(true)}
          onShowTreats={() => setShowTreatsDrawer(true)}
          selectedDate={selectedDate || new Date()}
          onClearDateFilter={clearDateFilter}
        />
        <ActiveMissions alerts={alerts || []} />
        
        {showCalendar && (
          <QuestCalendar 
            onClose={() => setShowCalendar(false)}
            selectedDate={selectedDate || new Date()}
            onDateSelect={handleDateSelect}
          />
        )}
        
        <TreatsDrawer
          isOpen={showTreatsDrawer}
          onClose={() => setShowTreatsDrawer(false)}
          rewards={rewards || []}
          playerStats={playerStats}
        />

        <AiInput onCreateQuest={handleCreateQuest} prefilledQuest={prefilledQuest} setPrefilledQuest={setPrefilledQuest} />
        
        {allQuests && allQuests.length > 0 && <AiSuggestion quests={allQuests} playerStats={playerStats} />}
        
        {activeTag && (
          <div className="flex items-center justify-between p-4 bg-gray-800 border-b border-gray-700">
            <div className="flex items-center gap-2">
              <TagIcon className="w-4 h-4 text-cyan-400" />
              <p className="text-sm text-white">
                Filtering by tag: <span className="font-bold text-cyan-300">{activeTag}</span>
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setActiveTag(null)}>
              Clear Filter
            </Button>
          </div>
        )}

        <div className="p-4 space-y-4">
          <QuestList 
            title="Today's Quests"
            quests={otherQuests}
            allQuests={allQuests.filter(q => q.type !== 'shopping')}
            icon="daily"
            onCompleteTask={handleCompleteTask}
            onEditDetails={handleOpenEditDialog}
            onTagClick={setActiveTag}
            onAddQuest={handleAddQuestInCategory}
            onScheduleQuest={handleScheduleQuest}
            allowFiltering={true}
          />
        
          <QuestList 
            title="Shopping List"
            quests={shoppingQuestsForSelectedDate}
            allQuests={allQuests.filter(q => q.type === 'shopping')}
            icon="shopping"
            onCompleteTask={handleCompleteTask}
            onEditDetails={handleOpenEditDialog}
            onTagClick={setActiveTag}
            onScheduleQuest={handleScheduleQuest}
          />

          <QuestList 
            title="Upcoming Preview"
            quests={upcomingQuests.slice(0,2)}
            allQuests={upcomingQuests}
            icon="daily"
            onCompleteTask={handleCompleteTask}
            onEditDetails={handleOpenEditDialog}
            onTagClick={setActiveTag}
            onScheduleQuest={handleScheduleQuest}
            defaultExpanded={false}
          />
        </div>
        
        <footer className="p-4 bg-gradient-to-r from-gray-900 to-gray-800 border-t border-gray-700">
          <div className="flex flex-col items-center justify-center gap-2 text-sm text-gray-400">
            <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <span>AI Quest Master is watching</span>
            </div>
            <p className="text-xs">&copy; {new Date().getFullYear()} Nuclear cat games. All rights reserved.</p>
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
                {editingQuest?.type === 'shopping' 
                  ? "Manage your shopping list items."
                  : "Add or modify the details for your quest. Use bullet points for sub-tasks (e.g., \"* Task 1\")."
                }
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="grid gap-4">
              {editingQuest?.type === 'shopping' ? (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <Input 
                      value={newShoppingItem}
                      onChange={(e) => setNewShoppingItem(e.target.value)}
                      placeholder="e.g., Milk"
                      onKeyDown={(e) => e.key === 'Enter' && handleAddShoppingItem()}
                    />
                    <Button onClick={handleAddShoppingItem}>Add</Button>
                  </div>
                  <div className="max-h-64 overflow-y-auto space-y-2 pr-2">
                  {shoppingList.map((item, index) => (
                    <div key={index} className="flex items-center gap-2 bg-gray-800 p-2 rounded-md">
                      <input 
                        type="checkbox"
                        checked={item.completed}
                        onChange={() => handleToggleShoppingItem(index)}
                        className="w-5 h-5 rounded border-2 bg-gray-900 form-checkbox border-emerald-500 checked:bg-emerald-600 focus:ring-0 focus:ring-offset-0"
                      />
                      <span className={`flex-1 ${item.completed ? 'line-through text-gray-500' : ''}`}>{item.name}</span>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => handleRemoveShoppingItem(index)}>
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                  </div>
                </div>
              ) : (
                <>
                <Label htmlFor="quest-details">Details</Label>
                <Textarea
                  id="quest-details"
                  value={questDetails}
                  onChange={(e) => setQuestDetails(e.target.value)}
                  placeholder="* Buy milk&#10;* Walk the dog"
                  rows={5}
                />
                </>
              )}
               <div className="space-y-2">
                  <Label htmlFor="quest-tags">Tags</Label>
                  <div className="flex gap-2">
                    <Input
                      id="quest-tags"
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      placeholder="e.g., Work, Urgent"
                      onKeyDown={(e) => e.key === 'Enter' && handleAddTag()}
                    />
                    <Button onClick={handleAddTag}>Add Tag</Button>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {questTags.map((tag, index) => (
                      <div key={index} className="flex items-center gap-1 bg-cyan-500/20 text-cyan-300 px-2 py-1 rounded-full text-xs">
                        {tag}
                        <button onClick={() => handleRemoveTag(tag)} className="ml-1 text-cyan-400 hover:text-white">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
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
