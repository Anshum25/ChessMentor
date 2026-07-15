'use client';

import { use, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { Loader2, BarChart2, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

import { triggerAnalysis, getGameAnalysis, MoveAnalysis } from '@/lib/analysis-api';
import { Button } from '@/components/ui/button';

import EvaluationGraph from '@/components/analysis/evaluation-graph';
import MoveTimeline    from '@/components/analysis/move-timeline';
import MetricCards     from '@/components/analysis/metric-cards';

import { AiCoachPanel } from '@/components/analysis/ai-coach-panel';

export default function AnalysisPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id: gameId } = use(params);
  const qc = useQueryClient();

  const [selectedIdx,  setSelectedIdx]  = useState<number | null>(null);
  const [selectedMove, setSelectedMove] = useState<MoveAnalysis | null>(null);
  const [boardFen,     setBoardFen]     = useState<string>(new Chess().fen());

  // ── Poll analysis status ──────────────────────────────────────────────────
  const { data: analysis, isLoading } = useQuery({
    queryKey: ['analysis', gameId],
    queryFn:  () => getGameAnalysis(gameId),
    refetchInterval: (query) => {
      const status = query.state.data?.analysis_status;
      return status === 'ANALYZING' || status === 'NONE' ? 2000 : false;
    },
  });

  // ── Trigger analysis on mount if not yet started ─────────────────────────
  const triggerMutation = useMutation({
    mutationFn: () => triggerAnalysis(gameId),
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['analysis', gameId] }),
    onError:    () => toast.error('Failed to start analysis'),
  });

  useEffect(() => {
    if (!analysis) return;
    if (analysis.analysis_status === 'NONE') {
      triggerMutation.mutate();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysis?.analysis_status]);

  // ── Board navigation ──────────────────────────────────────────────────────
  const handleMoveSelect = useCallback((move: MoveAnalysis, idx: number) => {
    setSelectedIdx(idx);
    setSelectedMove(move);
    setBoardFen(move.fen_after);
  }, []);

  // ── States ────────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
        <p className="text-slate-400">Loading analysis…</p>
      </div>
    );
  }

  const isAnalyzing = analysis?.analysis_status === 'ANALYZING' || analysis?.analysis_status === 'NONE';
  const isFailed    = analysis?.analysis_status === 'FAILED';
  const isDone      = analysis?.analysis_status === 'COMPLETED';

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 to-slate-900">
      <div className="container max-w-7xl mx-auto py-8 px-4 space-y-6">

        {/* Header */}
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/dashboard')}
            className="text-slate-400 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Dashboard
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold flex items-center gap-2 text-white">
              <BarChart2 className="w-6 h-6 text-blue-400" />
              Game Analysis
            </h1>
            {analysis?.opening_name && (
              <p className="text-sm text-slate-400 mt-0.5">{analysis.opening_name}</p>
            )}
          </div>
        </div>

        {/* Analyzing banner */}
        {isAnalyzing && (
          <div className="flex items-center gap-3 bg-blue-900/30 border border-blue-500/30 rounded-xl px-5 py-4">
            <Loader2 className="w-5 h-5 animate-spin text-blue-400 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-blue-300">Stockfish is analysing your game</p>
              <p className="text-xs text-slate-400">This may take 30–60 seconds depending on game length.</p>
            </div>
          </div>
        )}

        {/* Failed banner */}
        {isFailed && (
          <div className="bg-red-900/30 border border-red-500/30 rounded-xl px-5 py-4">
            <p className="text-sm font-semibold text-red-300">Analysis failed</p>
            <p className="text-xs text-slate-400">Please try again or contact support.</p>
          </div>
        )}

        {/* Main layout */}
        {isDone && analysis?.moves && (
          <>
            <EvaluationGraph moves={analysis.moves} />

            <div className="flex flex-col lg:flex-row gap-6">
              {/* Board */}
              <div className="flex-shrink-0 flex flex-col gap-4 items-center">
                <div className="w-full max-w-[480px] rounded-xl overflow-hidden shadow-2xl ring-1 ring-white/10">
                  <Chessboard
                    id="AnalysisBoard"
                    position={boardFen}
                    arePiecesDraggable={false}
                    boardOrientation="white"
                    animationDuration={200}
                    customDarkSquareStyle={{ backgroundColor: '#476378' }}
                    customLightSquareStyle={{ backgroundColor: '#b4c9cc' }}
                  />
                </div>
                {selectedMove && (
                  <div className="w-full max-w-[480px] bg-slate-900/60 rounded-xl border border-white/10 px-4 py-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-400">
                        Move {Math.floor((selectedIdx ?? 0) / 2) + 1} · {(selectedIdx ?? 0) % 2 === 0 ? 'White' : 'Black'}
                      </span>
                      <span className="text-sm font-bold text-white">{selectedMove.san_move}</span>
                    </div>
                    {selectedMove.best_move && selectedMove.best_move !== selectedMove.uci_move && (
                      <p className="text-xs text-slate-500 mt-1">
                        Best move was{' '}
                        <span className="text-blue-400 font-mono">{selectedMove.best_move}</span>
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Move Timeline */}
              <div className="flex-1 lg:max-w-[320px] min-h-[500px] flex flex-col">
                <MoveTimeline
                  moves={analysis.moves}
                  onSelect={handleMoveSelect}
                  selectedIndex={selectedIdx}
                />
              </div>

              {/* Metric Cards & AI Coach */}
              <div className="flex-1 flex flex-col gap-6 min-h-[500px]">
                <MetricCards analysis={analysis} selectedMove={selectedMove} />
                <div className="flex-1">
                  <AiCoachPanel 
                    gameId={gameId} 
                    currentMoveNumber={selectedIdx !== null ? selectedIdx + 1 : undefined} 
                  />
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
