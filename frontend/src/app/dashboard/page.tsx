'use client';

import { useAuthStore } from '@/store/auth';
import { createGame } from '@/lib/game-api';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { PlusCircle, PlayCircle, Trophy, History } from 'lucide-react';
import { toast } from 'sonner';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getProfile } from '@/lib/profile-api';

export default function Dashboard() {
  const { user } = useAuthStore();
  useQuery({ queryKey: ['profile'], queryFn: getProfile });
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);

  const handleCreateGame = async () => {
    try {
      setIsCreating(true);
      const game = await createGame();
      toast.success('Game created successfully!');
      router.push(`/game/${game.id}`);
    } catch {
      toast.error('Failed to create game');
      setIsCreating(false);
    }
  };

  return (
    <div className="container max-w-6xl mx-auto py-12 px-4">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-4">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent mb-2">
            Welcome back, {user?.email?.split('@')[0] || 'Player'}
          </h1>
          <p className="text-slate-400 text-lg">What would you like to play today?</p>
        </div>
        
        <Button 
          size="lg" 
          onClick={handleCreateGame} 
          disabled={isCreating}
          className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/20 rounded-full px-8"
        >
          {isCreating ? (
            <div className="flex items-center">
              <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin mr-2" />
              Setting up board...
            </div>
          ) : (
            <>
              <PlusCircle className="mr-2 h-5 w-5" />
              New Game
            </>
          )}
        </Button>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Quick Play Card */}
        <div className="group relative overflow-hidden rounded-2xl bg-slate-900/50 p-8 border border-white/5 hover:border-blue-500/50 transition-all duration-300">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <PlayCircle className="w-12 h-12 text-blue-400 mb-6" />
          <h3 className="text-xl font-bold text-white mb-2">Play Computer</h3>
          <p className="text-slate-400 mb-6">Challenge the ChessMentor AI engine at your skill level.</p>
          <Button variant="secondary" className="w-full bg-slate-800 hover:bg-slate-700 text-white" disabled>
            Coming Soon
          </Button>
        </div>

        {/* Puzzles Card */}
        <div className="group relative overflow-hidden rounded-2xl bg-slate-900/50 p-8 border border-white/5 hover:border-purple-500/50 transition-all duration-300">
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <Trophy className="w-12 h-12 text-purple-400 mb-6" />
          <h3 className="text-xl font-bold text-white mb-2">Tactics Puzzles</h3>
          <p className="text-slate-400 mb-6">Improve your game with AI-curated tactical puzzles.</p>
          <Button variant="secondary" className="w-full bg-slate-800 hover:bg-slate-700 text-white" disabled>
            Coming Soon
          </Button>
        </div>

        {/* Learning Profile Card */}
        <div 
          onClick={() => router.push('/learning')}
          className="group relative overflow-hidden rounded-2xl bg-slate-900/50 p-8 border border-white/5 hover:border-emerald-500/50 transition-all duration-300 cursor-pointer"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <History className="w-12 h-12 text-emerald-400 mb-6" />
          <h3 className="text-xl font-bold text-white mb-2">Learning Profile</h3>
          <p className="text-slate-400 mb-6">View your personalized coaching, missions, and progress.</p>
          <Button variant="secondary" className="w-full bg-slate-800 hover:bg-slate-700 text-white">
            View Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}
