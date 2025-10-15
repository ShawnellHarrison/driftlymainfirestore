import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface XpGainToastProps {
  show: boolean;
  xp: number;
}

export default function XpGainToast({ show, xp }: XpGainToastProps) {
  return (
    <div className={cn(
      "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 transition-all duration-300",
      show ? 'opacity-100 scale-100' : 'opacity-0 scale-75'
    )}>
      <div className="bg-yellow-400 text-gray-900 px-6 py-3 rounded-full font-bold text-lg shadow-2xl flex items-center gap-2 animate-bounce">
        <Star className="w-6 h-6 fill-current" />
        +{xp} XP
      </div>
    </div>
  );
}
