'use client';

import React, { useState } from 'react';
import { initialPlayerStats, initialAlerts, initialUpcomingEvents, initialAchievements, initialDailyQuests, initialShoppingQuests } from '@/lib/data';
import type { Quest, PlayerStats } from '@/lib/types';
import Header from '@/components/questify/Header';
import AchievementsBar from '@/components/questify/AchievementsBar';
import QuestCalendar from '@/components/questify/QuestCalendar';
import AiInput from '@/components/questify/AiInput';
import AiSuggestion from '@/components/questify/AiSuggestion';
import QuestList from '@/components/questify/QuestList';
import XpGainToast from '@/components/questify/XpGainToast';
import ActiveMissions from '@/components/questify/ActiveMissions';
import { Sparkles } from 'lucide-react';

export default function AIPlannerPage() {
  const [playerStats, setPlayerStats] = useState<PlayerStats>(initialPlayerStats);
  const [dailyQuests, setDailyQuests] = useState<Quest[]>(initialDailyQuests);
  const [shoppingQuests, setShoppingQuests] = useState<Quest[]>(initialShoppingQuests);

  const [aiSuggestion, setAiSuggestion] = useState(true);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showXPGain, setShowXPGain] = useState<{show: boolean, xp: number}>({show: false, xp: 0});

  const handleCompleteTask = (questId: string, questType: 'daily' | 'shopping') => {
    let questToUpdate: Quest | undefined;
    if (questType === 'daily') {
      const newQuests = dailyQuests.map(q => {
        if (q.id === questId) {
          questToUpdate = { ...q, completed: true };
          return questToUpdate;
        }
        return q;
      });
      setDailyQuests(newQuests);
    } else {
      const newQuests = shoppingQuests.map(q => {
        if (q.id === questId) {
          questToUpdate = { ...q, completed: true };
          return questToUpdate;
        }
        return q;
      });
      setShoppingQuests(newQuests);
    }

    if (questToUpdate) {
      setPlayerStats(prev => ({
        ...prev,
        xp: prev.xp + questToUpdate!.xp,
        todayPoints: prev.todayPoints + questToUpdate!.xp,
      }));
      setShowXPGain({show: true, xp: questToUpdate.xp});
      setTimeout(() => setShowXPGain({show: false, xp: 0}), 2000);
    }
  };

  const handleCreateQuest = (questIdea: string) => {
    // In a real app, this would call the AI to generate a quest.
    // For now, we'll add a placeholder quest.
    console.log('Creating quest for:', questIdea);
    const newQuest: Quest = {
      id: `dq-${Date.now()}`,
      title: questIdea,
      type: 'note',
      xp: 25,
      details: 'Newly created quest',
      completed: false,
      color: 'purple',
    };
    setDailyQuests(prev => [newQuest, ...prev]);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-indigo-900 to-blue-900 p-4 font-body">
      <div className="relative max-w-md mx-auto bg-gradient-to-b from-gray-900 to-gray-800 rounded-3xl shadow-2xl overflow-hidden border-2 border-purple-500/30">
        
        <XpGainToast show={showXPGain.show} xp={showXPGain.xp} />

        <Header 
          playerStats={playerStats}
          showCalendar={showCalendar}
          onToggleCalendar={() => setShowCalendar(prev => !prev)}
        />
        <ActiveMissions alerts={initialAlerts} />
        
        <AchievementsBar achievements={initialAchievements} />

        {showCalendar && (
          <QuestCalendar 
            upcomingEvents={initialUpcomingEvents}
            onClose={() => setShowCalendar(false)}
          />
        )}

        <AiInput onCreateQuest={handleCreateQuest} />

        {aiSuggestion && <AiSuggestion onSkip={() => setAiSuggestion(false)} />}

        <div className="p-4">
          <QuestList 
            title="Daily Quests"
            quests={dailyQuests}
            icon="target"
            onCompleteTask={(id) => handleCompleteTask(id, 'daily')}
          />
        </div>
        
        <div className="px-4 pb-4">
          <QuestList 
            title="Shopping Quest"
            quests={shoppingQuests}
            icon="shopping"
            onCompleteTask={(id) => handleCompleteTask(id, 'shopping')}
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
