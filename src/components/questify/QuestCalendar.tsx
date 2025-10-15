'use client';
import { useState } from 'react';
import type { UpcomingEvent } from '@/lib/types';
import { Sparkles, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface QuestCalendarProps {
  upcomingEvents: UpcomingEvent[];
  onClose: () => void;
}

export default function QuestCalendar({ upcomingEvents, onClose }: QuestCalendarProps) {
  const [selectedDate, setSelectedDate] = useState<string | null>(upcomingEvents[0]?.date || null);

  return (
    <div className="bg-gray-800 p-4 border-b border-gray-700">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-200 font-headline">Quest Calendar</h3>
        <Button variant="ghost" size="icon" onClick={onClose} className="h-7 w-7 text-gray-400 hover:text-gray-200">
          <X className="w-5 h-5" />
        </Button>
      </div>
      
      <div className="grid grid-cols-5 gap-2">
        {upcomingEvents.map((day, idx) => (
          <button
            key={idx}
            onClick={() => setSelectedDate(day.date)}
            className={cn(
              `relative p-3 rounded-xl transition text-left`,
              selectedDate === day.date 
                ? 'bg-gradient-to-br from-purple-600 to-indigo-600 text-white shadow-lg' 
                : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
            )}
          >
            <div className="text-xs font-semibold mb-1">{day.day}</div>
            <div className="text-lg font-bold mb-1">{day.date.split(' ')[1]}</div>
            {day.events > 0 && (
              <div className={cn(
                `absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold`,
                selectedDate === day.date 
                  ? 'bg-yellow-400 text-gray-900' 
                  : 'bg-purple-500 text-white'
              )}>
                {day.events}
              </div>
            )}
            {day.hasDeadline && (
              <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-red-500 rounded-full" />
            )}
          </button>
        ))}
      </div>

      <div className="mt-4 bg-gradient-to-r from-purple-900/50 to-blue-900/50 rounded-xl p-3 flex items-start gap-2 border border-purple-500/30">
        <Sparkles className="w-4 h-4 text-purple-400 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-gray-300">
          Complete all Wednesday missions for a <span className="text-yellow-400 font-bold">2x XP bonus</span>! 🎯
        </p>
      </div>
    </div>
  );
}
