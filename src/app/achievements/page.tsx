'use client';

import { allAchievements } from '@/lib/data';
import type { Achievement } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Check, Trophy } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import AuthGuard from '@/components/auth/AuthGuard';

const AchievementItem = ({ achievement }: { achievement: Achievement }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={cn(
        "bg-gray-800/50 border-2 rounded-2xl p-4 flex items-center gap-4 transition-all duration-300",
        achievement.unlocked ? "border-yellow-500/50 shadow-lg shadow-yellow-500/10" : "border-gray-700 opacity-60"
      )}
    >
      <div className={cn("w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0", achievement.unlocked ? "bg-yellow-500/20" : "bg-gray-700")}>
        <achievement.icon className={cn("w-6 h-6", achievement.unlocked ? achievement.color : "text-gray-400")} />
      </div>
      <div className="flex-1">
        <h3 className={cn("font-bold font-headline", achievement.unlocked ? "text-yellow-300" : "text-gray-300")}>
          {achievement.label}
        </h3>
        <p className="text-sm text-gray-400 font-body">{achievement.description}</p>
      </div>
      {achievement.unlocked && (
        <div className="text-green-400 flex items-center gap-1 text-sm font-bold">
          <Check className="w-5 h-5" />
          <span>Unlocked</span>
        </div>
      )}
    </motion.div>
  );
};


function AchievementsPage() {
  const unlockedCount = allAchievements.filter(a => a.unlocked).length;
  const totalCount = allAchievements.length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-indigo-900 to-blue-900 p-4 font-body">
      <div className="max-w-md mx-auto bg-gradient-to-b from-gray-900 to-gray-800 rounded-3xl shadow-2xl overflow-hidden border-2 border-purple-500/30">
        <header className="p-4 flex items-center gap-4 border-b border-gray-700 sticky top-0 bg-gray-900/80 backdrop-blur-sm z-10">
          <Button asChild variant="ghost" size="icon" className="text-gray-300 hover:bg-gray-700">
            <Link href="/">
              <ArrowLeft className="w-5 h-5" />
            </Link>
          </Button>
          <h1 className="text-xl font-bold text-white font-headline flex items-center gap-2">
            <Trophy className="w-6 h-6 text-yellow-400"/>
            Achievements
          </h1>
        </header>

        <div className="p-4">
            <div className="mb-6 text-center">
                <p className="text-lg text-yellow-300 font-bold">{unlockedCount} / {totalCount}</p>
                <p className="text-sm text-gray-400">Achievements Unlocked</p>
                <div className="w-full bg-gray-700 rounded-full h-2.5 mt-2">
                    <div 
                        className="bg-yellow-500 h-2.5 rounded-full" 
                        style={{width: `${(unlockedCount / totalCount) * 100}%`}}>
                    </div>
                </div>
            </div>

            <div className="space-y-3">
                {allAchievements.map(achievement => (
                    <AchievementItem key={achievement.id} achievement={achievement} />
                ))}
            </div>
        </div>
      </div>
    </div>
  );
}

export default function Achievements() {
  return (
    <AuthGuard>
      <AchievementsPage />
    </AuthGuard>
  )
}
