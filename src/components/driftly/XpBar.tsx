import { Star, Zap } from 'lucide-react';

interface XpBarProps {
  xp: number;
  xpToNext: number;
  level: number;
}

export default function XpBar({ xp, xpToNext, level }: XpBarProps) {
  const progressPercentage = (xp / xpToNext) * 100;

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl p-3 mb-3 font-body">
      <div className="flex items-center justify-between mb-2">
         <div className="bg-yellow-400 text-gray-900 font-bold px-3 py-1 rounded-full text-sm flex items-center gap-1 flex-shrink-0">
            <Zap className="w-4 h-4" />
            Level {level}
        </div>
        <span className="text-xs text-purple-200">{xp} / {xpToNext} XP</span>
      </div>
      <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
        <div 
          className="h-full bg-gradient-to-r from-yellow-400 via-orange-400 to-pink-500 rounded-full transition-all duration-500 relative"
          style={{ width: `${progressPercentage}%` }}
        >
          <div className="absolute inset-0 bg-white/20 animate-pulse" />
        </div>
      </div>
    </div>
  );
}
