'use client';
import { X, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';

interface QuestCalendarProps {
  onClose: () => void;
  selectedDate: Date;
  onDateSelect: (date: Date) => void;
}

export default function QuestCalendar({ onClose, selectedDate, onDateSelect }: QuestCalendarProps) {
  const selectedDayName = format(selectedDate, 'EEEE');

  return (
    <div className="bg-gray-800 p-4 border-b border-gray-700">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-200 font-headline">Quest Calendar</h3>
        <Button variant="ghost" size="icon" onClick={onClose} className="h-7 w-7 text-gray-400 hover:text-gray-200">
          <X className="w-5 h-5" />
        </Button>
      </div>
      
      <div className="bg-gray-900 rounded-xl">
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={(day) => day && onDateSelect(day)}
          className="p-0"
          classNames={{
            root: "w-full",
            head_cell: "w-full text-gray-400 font-normal",
            day: "w-full h-10",
            day_selected: "bg-purple-600 text-white hover:bg-purple-500 focus:bg-purple-600",
            day_today: "ring-2 ring-purple-500 rounded-md"
          }}
        />
      </div>

      <div className="mt-4 bg-gradient-to-r from-purple-900/50 to-blue-900/50 rounded-xl p-3 flex items-start gap-2 border border-purple-500/30">
        <Sparkles className="w-4 h-4 text-purple-400 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-gray-300">
          Complete all {selectedDayName} missions for a <span className="text-yellow-400 font-bold">2x XP bonus</span>! 🎯
        </p>
      </div>
    </div>
  );
}
