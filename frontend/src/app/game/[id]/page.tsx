'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { getGame, getGameHistory } from '@/lib/game-api';
import { useGameStore } from '@/store/game';
import { useAuthStore } from '@/store/auth';
import { ProtectedRoute } from '@/components/auth/protected-route';
import ChessBoardComponent from '@/components/game/chess-board';
import MoveHistory from '@/components/game/move-history';
import GameControls from '@/components/game/game-controls';
import CapturedPieces from '@/components/game/captured-pieces';
import { AiCoachPanel } from '@/components/analysis/ai-coach-panel';
import { Loader2, BarChart2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

function GamePageInner({ gameId }: { gameId: string }) {
  const router = useRouter();
  const { setActiveGame, setMoves, resetState, activeGame, moves, orientation } = useGameStore();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [isInitializing, setIsInitializing] = useState(true);

  // Only run queries once the user session has been restored
  const { data: game, error: gameError, isLoading: isGameLoading } = useQuery({
    queryKey: ['game', gameId],
    queryFn: () => getGame(gameId),
    enabled: isAuthenticated,
    // Refetch the game record (status, pgn) every 5 s while active,
    // but do NOT rely on this to drive the board — the board is driven locally.
    refetchInterval: (query) =>
      query.state.data?.status === 'ACTIVE' ? 5000 : false,
  });

  const { data: history, error: historyError } = useQuery({
    queryKey: ['gameHistory', gameId],
    queryFn: () => getGameHistory(gameId),
    enabled: isAuthenticated && !!game,
  });

  useEffect(() => {
    if (gameError || historyError) {
      toast.error('Failed to load game');
      router.push('/dashboard');
      return;
    }

    if (game && history) {
      const currentState = useGameStore.getState();
      const currentMovesLength = currentState.moves.length;
      const isInitialLoad = !currentState.activeGame;
      
      // Only update if fetched data is not stale compared to our optimistic local state
      if (isInitialLoad || history.length > currentMovesLength || (history.length === currentMovesLength && game.status !== currentState.activeGame?.status)) {
        setActiveGame(game);
        setMoves(history);
      }
      setIsInitializing(false);
    }
  }, [game, history, gameError, historyError, router, setActiveGame, setMoves]);

  // Clean up on unmount
  useEffect(() => {
    return () => resetState();
  }, [resetState]);

  if (!isAuthenticated || isInitializing || isGameLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)]">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500 mb-4" />
        <p className="text-slate-400">Loading game board...</p>
      </div>
    );
  }

  return (
    <div className="container max-w-6xl mx-auto py-8 px-4">
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Left Side: Board & Controls */}
        <div className="flex-1 w-full space-y-6">
          <div className="flex justify-between items-center bg-slate-900/50 p-4 rounded-xl border border-white/10 backdrop-blur-sm">
            <div>
              <h2 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
                Chess Game
              </h2>
              <p className="text-sm text-slate-400">
                Status: <span className="font-semibold text-white">{activeGame?.status}</span>
              </p>
            </div>
            <GameControls />
          </div>

          {activeGame?.status !== 'ACTIVE' && (
            <div className="flex items-center gap-3 bg-emerald-900/20 border border-emerald-500/20 rounded-xl px-4 py-3">
              <span className="text-sm text-emerald-300 font-semibold flex-1">
                Game over · {activeGame?.status}
              </span>
              <Button
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-white"
                onClick={() => router.push(`/analysis/${gameId}`)}
              >
                <BarChart2 className="w-4 h-4 mr-1.5" />
                Analyze Game
              </Button>
            </div>
          )}
          
          {/* Top Captured Pieces */}
          {activeGame && (
            <div className="px-2">
              <CapturedPieces fen={activeGame.fen} color={orientation === 'white' ? 'b' : 'w'} />
            </div>
          )}
          
          <ChessBoardComponent />

          {/* Bottom Captured Pieces */}
          {activeGame && (
            <div className="px-2">
              <CapturedPieces fen={activeGame.fen} color={orientation === 'white' ? 'w' : 'b'} />
            </div>
          )}
        </div>

        {/* Right Side: History & Chat */}
        <div className="w-full lg:w-[400px] shrink-0 flex flex-col gap-6 lg:h-[650px]">
          <div className="flex-1 min-h-[250px] min-h-0 overflow-hidden flex flex-col">
            <MoveHistory />
          </div>
          <div className="flex-[1.5] min-h-[350px]">
            <AiCoachPanel gameId={gameId} currentMoveNumber={moves.length} autoTriggerOnMove={true} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function GamePage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  return (
    <ProtectedRoute>
      <GamePageInner gameId={resolvedParams.id} />
    </ProtectedRoute>
  );
}
