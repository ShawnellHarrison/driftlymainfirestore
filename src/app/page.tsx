'use client';

import React, { useState } from 'react';
import { initialPlayerStats, initialAlerts, initialUpcomingEvents, initialAchievements, initialDailyQuests, initialShoppingQuests } from '@/lib/data';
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

export default function AIPlannerPage() {
  const [playerStats, setPlayerStats] = useState<PlayerStats>(initialPlayerStats);
  const [dailyQuests, setDailyQuests] = useState<Quest[]>(initialDailyQuests);
  const [shoppingQuests, setShoppingQuests] = useState<Quest[]>(initialShoppingQuests);

  const [aiSuggestion, setAiSuggestion] = useState(true);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showXPGain, setShowXPGain] = useState<{show: boolean, xp: number}>({show: false, xp: 0});

  const [selectedDate, setSelectedDate] = useState<string | null>(initialUpcomingEvents[0]?.date || null);
  const [selectedDay, setSelectedDay] = useState<string | null>(initialUpcomingEvents[0]?.day || null);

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

  const handleCreateQuest = (questIdea: string, audioDataUri?: string) => {
    console.log('Creating quest for:', questIdea);
    const newQuest: Quest = {
      id: `dq-${Date.now()}`,
      title: questIdea,
      type: audioDataUri ? 'voice' : 'note',
      xp: 25,
      details: audioDataUri ? 'Voice Quest' : 'Newly created quest',
      completed: false,
      color: audioDataUri ? 'green' : 'purple',
      audioDataUri: audioDataUri,
    };
    setDailyQuests(prev => [newQuest, ...prev]);
  };
  
  const handleDateSelect = (date: string, day: string) => {
    setSelectedDate(date);
    setSelectedDay(day);
  };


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
