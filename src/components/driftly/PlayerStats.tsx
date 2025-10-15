import type { PlayerStats } from '@/lib/types';
import { Flame, Target, Trophy } from 'lucide-react';

interface PlayerStatsGridProps {
  stats: PlayerStats;
}

const getRank = (level: number): string => {
  if (level < 2) return "Newbie";
  if (level < 5) return "Apprentice";
  if (level < 10) return "Adept";
  if (level < 15) return "Expert";
  return "Master";
};

export default function PlayerStatsGrid({ stats }: PlayerStatsGridProps) {
  const rank = getRank(stats.level);
  
  return (
    <div className="grid grid-cols-3 gap-2 font-body">
      <div className="bg-orange-500/20 backdrop-blur-sm rounded-lg p-2 border border-orange-400/30">
        <div className="flex items-center justify-center gap-1 mb-1">
          <Flame className="w-4 h-4 text-orange-400" />
          <span className="text-xs font-semibold text-orange-200">Streak</span>
        </div>
        <div className="text-center text-xl font-bold">{stats.streak}</div>
      </div>
      <div className="bg-blue-500/20 backdrop-blur-sm rounded-lg p-2 border border-blue-400/30">
        <div className="flex items-center justify-center gap-1 mb-1">
          <Target className="w-4 h-4 text-blue-400" />
          <span className="text-xs font-semibold text-blue-200">Today</span>
        </div>
        <div className="text-center text-xl font-bold">{stats.todayPoints}/{stats.dailyGoal}</div>
      </div>
      <div className="bg-purple-500/20 backdrop-blur-sm rounded-lg p-2 border border-purple-400/30">
        <div className="flex items-center justify-center gap-1 mb-1">
          <Trophy className="w-4 h-4 text-yellow-400" />
          <span className="text-xs font-semibold text-purple-200">Rank</span>
        </div>
        <div className="text-center text-xl font-bold">{rank}</div>
      </div>
    </div>
  );
}
