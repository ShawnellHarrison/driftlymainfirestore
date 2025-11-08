
import type { PlayerStats, Writing } from '@/lib/types';
import { CalendarDays, MoreVertical, Trash2, Zap, Gift, X, User, PenSquare, ChevronDown, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import XpBar from './XpBar';
import PlayerStatsGrid from './PlayerStats';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { format, isToday } from 'date-fns';
import Link from 'next/link';
import { Book, Clapperboard, Lightbulb } from 'lucide-react';
import { useAuth } from '@/firebase';
import { signOut } from 'firebase/auth';
import { useRouter } from 'next/navigation';


interface HeaderProps {
  playerStats: PlayerStats;
  writings: Writing[];
  showCalendar: boolean;
  onToggleCalendar: () => void;
  onDeleteAllQuests: () => void;
  onShowTreats: () => void;
  selectedDate: Date;
  onClearDateFilter: () => void;
}

const categoryIcons = {
  Chapter: Book,
  Screenplay: Clapperboard,
  Idea: Lightbulb,
};


export default function Header({ playerStats, writings, showCalendar, onToggleCalendar, onDeleteAllQuests, onShowTreats, selectedDate, onClearDateFilter }: HeaderProps) {
  const dayName = format(selectedDate, 'EEEE');
  const formattedDate = format(selectedDate, 'MMMM d, yyyy');
  const showClearButton = !isToday(selectedDate);
  const sortedWritings = [...writings].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const auth = useAuth();
  const router = useRouter();

  const handleSignOut = () => {
    if (auth) {
      signOut(auth).then(() => {
        router.push('/login');
      });
    }
  };


  return (
    <header className="bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 p-4 md:p-6 text-white relative overflow-hidden font-headline">
      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.1),transparent)]" />
      <div className="relative z-10">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1 min-w-0">
             <div className="flex items-center gap-2 mb-2">
                <h1 className="text-2xl font-bold truncate">{dayName}'s Quests</h1>
                {showClearButton && (
                    <Button onClick={onClearDateFilter} variant="ghost" size="sm" className="h-auto px-2 py-1 text-xs bg-white/20 hover:bg-white/30 text-white rounded-md flex-shrink-0">
                    <X className="w-3 h-3 mr-1"/>
                    Today
                    </Button>
                )}
            </div>
            <p className="text-purple-200 text-sm font-body truncate">{formattedDate}</p>
          </div>
           <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                size="icon"
                variant="ghost"
                className="bg-white/20 backdrop-blur-sm h-9 w-9 rounded-xl hover:bg-white/30 transition flex-shrink-0"
              >
                <MoreVertical className="w-5 h-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-gray-800 border-gray-700 text-white">
              <DropdownMenuItem asChild className="focus:bg-gray-700 focus:text-white cursor-pointer">
                <Link href="/profile">
                  <User className="mr-2 h-4 w-4" />
                  <span>Profile / Settings</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="focus:bg-gray-700 focus:text-white cursor-pointer">
                <Link href="/profile">
                  <Zap className="mr-2 h-4 w-4" />
                  <span>Subscribe</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-gray-700" />
              <DropdownMenuItem onClick={onDeleteAllQuests} className="text-red-400 focus:bg-gray-700 focus:text-red-300">
                <Trash2 className="mr-2 h-4 w-4" />
                <span>Delete All Quests</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleSignOut} className="focus:bg-gray-700 focus:text-white cursor-pointer">
                <LogOut className="mr-2 h-4 w-4" />
                <span>Sign Out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="flex items-center gap-2 mb-4 overflow-x-auto pb-2 -mx-4 px-4">
             <Button 
                size="icon"
                variant="ghost"
                onClick={onToggleCalendar}
                className="bg-white/20 backdrop-blur-sm h-9 w-9 rounded-xl hover:bg-white/30 transition flex-shrink-0"
              >
                <CalendarDays className="w-5 h-5" />
              </Button>
              <Button 
                size="icon"
                variant="ghost"
                onClick={onShowTreats}
                className="bg-white/20 backdrop-blur-sm h-9 w-9 rounded-xl hover:bg-white/30 transition flex-shrink-0"
              >
                <Gift className="w-5 h-5" />
              </Button>
               <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="bg-white/20 backdrop-blur-sm h-9 w-9 rounded-xl hover:bg-white/30 transition flex-shrink-0 relative"
                  >
                    <PenSquare className="w-5 h-5" />
                     {writings.length > 0 && <span className="absolute -top-1 -right-1 bg-purple-400 text-white text-xs w-4 h-4 flex items-center justify-center rounded-full border-2 border-indigo-500">{writings.length}</span>}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="bg-gray-800 border-gray-700 text-white w-64">
                    <DropdownMenuLabel>Writing Projects</DropdownMenuLabel>
                    <DropdownMenuSeparator className="bg-gray-700"/>
                    {sortedWritings.length > 0 ? (
                      sortedWritings.slice(0, 20).map(writing => {
                        const Icon = categoryIcons[writing.category] || PenSquare;
                        return (
                          <DropdownMenuItem key={writing.id} asChild className="focus:bg-gray-700 focus:text-white cursor-pointer">
                              <Link href={`/writing?id=${writing.id}`} className="flex items-center justify-between">
                                  <div className="flex items-center gap-2 truncate">
                                    <Icon className="w-4 h-4 text-gray-400" />
                                    <span className="truncate">{writing.title}</span>
                                  </div>
                              </Link>
                          </DropdownMenuItem>
                        )
                      })
                    ) : (
                       <DropdownMenuItem disabled>No writing projects yet.</DropdownMenuItem>
                    )}
                     <DropdownMenuSeparator className="bg-gray-700"/>
                      <DropdownMenuItem asChild className="focus:bg-gray-700 focus:text-white cursor-pointer">
                        <Link href="/writing">Go to Writing Section</Link>
                      </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
        </div>


        <XpBar xp={playerStats.xp} xpToNext={playerStats.xpToNext} level={playerStats.level} />
        <PlayerStatsGrid stats={playerStats} />
      </div>
    </header>
  );
}
