import type { Achievement } from '@/lib/types';
import Link from 'next/link';

interface AchievementsBarProps {
  achievements: Achievement[];
}

export default function AchievementsBar({ achievements }: AchievementsBarProps) {
  if (achievements.length === 0) {
    return null;
  }
  
  return (
    <Link href="/achievements" className="block bg-gradient-to-r from-gray-800 to-gray-900 px-4 py-3 border-y border-gray-700 hover:bg-gray-700/50 transition-colors">
      <div className="flex items-center gap-3 overflow-x-auto">
        <span className="text-xs text-gray-400 whitespace-nowrap font-headline">Recent:</span>
        <div className="flex items-center gap-3">
          {achievements.map((achievement) => (
            <div key={achievement.id} className="flex items-center gap-1 bg-gray-700/50 px-3 py-1 rounded-full whitespace-nowrap">
              <achievement.icon className={`w-3 h-3 ${achievement.color}`} />
              <span className="text-xs text-gray-300 font-body">{achievement.label}</span>
            </div>
          ))}
        </div>
      </div>
    </Link>
  );
}
