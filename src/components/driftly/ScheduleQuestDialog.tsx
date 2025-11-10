'use client';

import { useState, useEffect } from 'react';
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
  onSchedule: (dates: Date[]) => void;
  questTitle: string;
}

export default function ScheduleQuestDialog({
  isOpen,
  onClose,
  onSchedule,
  questTitle,
}: ScheduleQuestDialogProps) {
  const [selectedDates, setSelectedDates] = useState<Date[]>([]);

  useEffect(() => {
    // Reset selected dates when the dialog is opened
    if (isOpen) {
      setSelectedDates([]);
    }
  }, [isOpen]);

  const handleSchedule = () => {
    if (selectedDates.length > 0) {
      onSchedule(selectedDates);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Schedule "{questTitle}"</AlertDialogTitle>
          <AlertDialogDescription>
            Select one or more dates to add this quest to. Each selected day will get its own separate instance of the quest.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="flex justify-center">
          <Calendar
            mode="multiple"
            min={1} // Allow selecting at least one day
            selected={selectedDates}
            onSelect={(days) => setSelectedDates(days || [])}
            className="p-0"
            classNames={{
              day_selected: "bg-purple-600 text-white hover:bg-purple-500 focus:bg-purple-600",
              day_today: "ring-2 ring-purple-500 rounded-md",
            }}
          />
        </div>
         <div className="text-sm text-gray-400">
            Selected: {selectedDates.length} day(s)
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onClose}>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleSchedule} disabled={selectedDates.length === 0}>
            Schedule
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
