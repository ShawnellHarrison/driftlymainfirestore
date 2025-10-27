'use client';

import { useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";

interface ScheduleQuestDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSchedule: (date: Date) => void;
  initialDate?: Date;
}

export default function ScheduleQuestDialog({
  isOpen,
  onClose,
  onSchedule,
  initialDate,
}: ScheduleQuestDialogProps) {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(initialDate || new Date());

  const handleSchedule = () => {
    if (selectedDate) {
      onSchedule(selectedDate);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Schedule Quest</AlertDialogTitle>
          <AlertDialogDescription>
            Pick a date to schedule this quest for. It will appear in that day's view.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="flex justify-center">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={setSelectedDate}
            className="p-0"
            classNames={{
              day_selected: "bg-purple-600 text-white hover:bg-purple-500 focus:bg-purple-600",
              day_today: "ring-2 ring-purple-500 rounded-md",
            }}
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onClose}>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleSchedule} disabled={!selectedDate}>
            Schedule
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
