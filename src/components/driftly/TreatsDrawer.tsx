'use client';

import { useState } from 'react';
import { collection, doc } from 'firebase/firestore';
import { useUser, useFirestore, useMemoFirebase } from '@/firebase';
import { addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import type { PlayerStats, Reward } from '@/lib/types';
import { Gift, Coffee, ShoppingCart, Activity, Tag, Check, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import Confetti from 'react-dom-confetti';

const treatTypeIcons = {
  Coffee: Coffee,
  Snack: Sparkles,
  Activity: Activity,
  Shopping: ShoppingCart,
  Other: Tag,
};

const AddTreatForm = ({ onAddTreat }: { onAddTreat: (treat: Omit<Reward, 'id' | 'userId' | 'unlocked' | 'claimed'>) => void }) => {
  const [name, setName] = useState('');
  const [type, setType] = useState<Reward['type']>('Coffee');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onAddTreat({ name, type });
      setName('');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="treat-name">Treat Name</Label>
        <Input id="treat-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Morning Latte" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="treat-type">Type</Label>
        <Select value={type} onValueChange={(value: Reward['type']) => setType(value)}>
          <SelectTrigger>
            <SelectValue placeholder="Select a type" />
          </SelectTrigger>
          <SelectContent>
            {Object.keys(treatTypeIcons).map((treatType) => (
              <SelectItem key={treatType} value={treatType}>{treatType}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" className="w-full">Add Treat</Button>
    </form>
  );
};


interface TreatsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  rewards: Reward[];
  playerStats: PlayerStats;
}

export default function TreatsDrawer({ isOpen, onClose, rewards, playerStats }: TreatsDrawerProps) {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [claimedTreatId, setClaimedTreatId] = useState<string | null>(null);

  const rewardsCollectionRef = useMemoFirebase(() => user ? collection(firestore, 'users', user.uid, 'rewards') : null, [firestore, user]);

  const handleAddTreat = (treat: Omit<Reward, 'id' | 'userId' | 'unlocked' | 'claimed'>) => {
    if (!rewardsCollectionRef || !user) return;
    const newReward: Omit<Reward, 'id'> = {
      ...treat,
      userId: user.uid,
      unlocked: false,
      claimed: false,
    };
    addDocumentNonBlocking(rewardsCollectionRef, newReward);
    toast({ title: 'Treat Added!', description: `"${treat.name}" is ready to be earned.` });
  };

  const handleClaimTreat = (reward: Reward) => {
    if (!user) return;
    const rewardDocRef = doc(firestore, 'users', user.uid, 'rewards', reward.id);
    updateDocumentNonBlocking(rewardDocRef, { claimed: true });
    setClaimedTreatId(reward.id);
    setTimeout(() => setClaimedTreatId(null), 2000); // Reset after confetti animation
    toast({ title: '🎉 Treat Claimed! 🎉', description: `Enjoy your ${reward.name}!` });
  };
  
  const dailyGoalMet = playerStats.todayPoints >= playerStats.dailyGoal;
  
  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent className="flex flex-col">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2"><Gift /> Daily Treats</SheetTitle>
          <SheetDescription>
            Reward yourself for hitting your goals. Add a treat and unlock it by completing your daily XP target.
          </SheetDescription>
        </SheetHeader>
        
        <div className="flex-1 overflow-y-auto space-y-4 py-4">
            <div className="mb-4 p-3 rounded-lg bg-gray-800 border border-gray-700">
                <h4 className="font-semibold mb-2 text-white">How to Unlock</h4>
                <div className={cn("flex items-center gap-2 p-2 rounded-md", dailyGoalMet ? "bg-green-500/20 text-green-300" : "bg-gray-700 text-gray-400")}>
                    {dailyGoalMet ? <Check className="w-5 h-5" /> : <div className="w-5 h-5 rounded-full border-2 border-gray-500" />}
                    <span className="flex-1 text-sm">Complete your daily goal ({playerStats.todayPoints}/{playerStats.dailyGoal} XP)</span>
                </div>
            </div>

            <div className="space-y-3">
                {rewards.map(reward => {
                    const TreatIcon = treatTypeIcons[reward.type] || Tag;
                    const isUnlocked = dailyGoalMet && !reward.claimed;
                    return (
                        <div key={reward.id} className="bg-gray-800 p-3 rounded-lg border border-gray-700 flex items-center gap-3 relative">
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                                <Confetti active={claimedTreatId === reward.id} />
                            </div>
                            <TreatIcon className="w-5 h-5 text-purple-400" />
                            <div className="flex-1">
                                <p className={cn("font-medium", reward.claimed ? "line-through text-gray-500" : "text-white")}>{reward.name}</p>
                                <p className="text-xs text-gray-400">{reward.type}</p>
                            </div>
                            {isUnlocked ? (
                                <Button size="sm" onClick={() => handleClaimTreat(reward)} className="bg-yellow-500 hover:bg-yellow-400 text-black">
                                    Claim
                                </Button>
                            ) : (
                                <div className={cn("text-xs px-2 py-1 rounded-full", reward.claimed ? "bg-green-500/20 text-green-400" : "bg-gray-700 text-gray-500")}>
                                    {reward.claimed ? 'Claimed' : 'Locked'}
                                </div>
                            )}
                        </div>
                    );
                })}
                 {rewards.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                        <p>No treats yet!</p>
                        <p className="text-xs">Add a treat below to get started.</p>
                    </div>
                )}
            </div>
        </div>

        <SheetFooter className="mt-auto border-t border-gray-700 pt-4">
            <div className="w-full">
                <h4 className="font-semibold mb-2 text-white">Add a New Treat</h4>
                <AddTreatForm onAddTreat={handleAddTreat} />
            </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
