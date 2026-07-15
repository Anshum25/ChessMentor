'use client';

import { MoveAnalysis } from '@/lib/analysis-api';
import { ScrollArea } from '@/components/ui/scroll-area';

interface Props {
  moves: MoveAnalysis[];
  onSelect: (move: MoveAnalysis, index: number) => void;
  selectedIndex: number | null;
}

const classConfig: Record<string, { icon: string; colour: string; label: string }> = {
  'Best Move':  { icon: '★', colour: 'text-emerald-400',  label: 'Best Move' },
  'Excellent':  { icon: '✓',  colour: 'text-green-400',    label: 'Excellent' },
  'Good':       { icon: '•',  colour: 'text-blue-400',     label: 'Good' },
  'Inaccuracy': { icon: '?',  colour: 'text-yellow-400',   label: 'Inaccuracy' },
  'Mistake':    { icon: '?!', colour: 'text-orange-400',   label: 'Mistake' },
  'Blunder':    { icon: '??', colour: 'text-red-500',      label: 'Blunder' },
  'Missed Win': { icon: '⬛', colour: 'text-purple-400',   label: 'Missed Win' },
};

function evalLabel(cp: number | null): string {
  if (cp === null) return '—';
  if (cp >= 10000)  return 'M+';
  if (cp <= -10000) return 'M-';
  const pawns = (Math.abs(cp) / 100).toFixed(1);
  return cp >= 0 ? `+${pawns}` : `-${pawns}`;
}

export default function MoveTimeline({ moves, onSelect, selectedIndex }: Props) {
  // Group into pairs (White, Black)
  const pairs: Array<[MoveAnalysis, MoveAnalysis | undefined]> = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push([moves[i], moves[i + 1]]);
  }

  const renderMove = (move: MoveAnalysis, idx: number) => {
    const cfg = classConfig[move.classification ?? ''] ?? { icon: '', colour: 'text-slate-400', label: '' };
    const isSelected = selectedIndex === idx;
    return (
      <button
        key={move.id}
        onClick={() => onSelect(move, idx)}
        className={`
          flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-sm transition-all duration-150 w-full text-left
          ${isSelected ? 'bg-blue-600/30 ring-1 ring-blue-500/50' : 'hover:bg-white/5'}
        `}
      >
        <span className={`font-bold text-xs w-5 shrink-0 ${cfg.colour}`}>{cfg.icon}</span>
        <span className="font-semibold text-slate-100 flex-1">{move.san_move}</span>
        <span className="text-xs text-slate-500 shrink-0">{evalLabel(move.evaluation)}</span>
      </button>
    );
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/60 rounded-xl border border-white/10 overflow-hidden">
      <div className="px-4 py-3 border-b border-white/10 bg-slate-900/80 shrink-0">
        <h3 className="font-semibold text-sm text-slate-200">Move Timeline</h3>
        <p className="text-xs text-slate-500 mt-0.5">Click any move to jump to that position</p>
      </div>

      <ScrollArea className="flex-1 px-2 py-2">
        <div className="space-y-0.5">
          {pairs.map(([white, black], pairIdx) => (
            <div key={pairIdx} className="grid grid-cols-[2.5rem_1fr_1fr] items-center gap-1">
              <span className="text-xs text-slate-500 pl-2">{pairIdx + 1}.</span>
              {renderMove(white, pairIdx * 2)}
              {black ? renderMove(black, pairIdx * 2 + 1) : <div />}
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
