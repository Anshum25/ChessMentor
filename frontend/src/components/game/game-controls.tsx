'use client';

import { Button } from '@/components/ui/button';
import { useGameStore } from '@/store/game';
import { FlipVertical, Hash, Flag } from 'lucide-react';
import { deleteGame } from '@/lib/game-api';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

export default function GameControls() {
  const { toggleOrientation, toggleCoordinates, showCoordinates, activeGame, engineDifficulty, setEngineDifficulty } = useGameStore();
  const router = useRouter();

  const handleResign = async () => {
    if (!activeGame) return;
    try {
      await deleteGame(activeGame.id);
      toast.success('Game abandoned');
      router.push('/dashboard');
    } catch {
      toast.error('Failed to abandon game');
    }
  };

  return (
    <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
      <select
        className="bg-slate-900/50 hover:bg-slate-800 border border-white/10 rounded-md px-3 py-1 text-sm outline-none focus:border-blue-500/50 transition-colors"
        value={engineDifficulty}
        onChange={(e) => setEngineDifficulty(e.target.value)}
      >
        <option value="Beginner">Beginner</option>
        <option value="Intermediate">Intermediate</option>
        <option value="Advanced">Advanced</option>
        <option value="Expert">Expert</option>
      </select>

      <Button 
        variant="outline" 
        size="sm"
        onClick={toggleOrientation}
        className="bg-slate-900/50 hover:bg-slate-800 border-white/10"
      >
        <FlipVertical className="w-4 h-4 mr-2" />
        Flip Board
      </Button>
      
      <Button 
        variant="outline" 
        size="sm"
        onClick={toggleCoordinates}
        className={`bg-slate-900/50 hover:bg-slate-800 border-white/10 ${!showCoordinates && 'opacity-50'}`}
      >
        <Hash className="w-4 h-4 mr-2" />
        {showCoordinates ? 'Hide Coords' : 'Show Coords'}
      </Button>

      <Button 
        variant="destructive" 
        size="sm"
        onClick={handleResign}
        className="ml-auto"
      >
        <Flag className="w-4 h-4 mr-2" />
        Resign
      </Button>
    </div>
  );
}
