'use client';

import { GameAnalysis, MoveAnalysis } from '@/lib/analysis-api';

interface Props {
  analysis: GameAnalysis;
  selectedMove: MoveAnalysis | null;
}

function AccuracyRing({ value, label, colour }: { value: number; label: string; colour: string }) {
  const radius = 32;
  const circ   = 2 * Math.PI * radius;
  const offset = circ - (value / 100) * circ;
  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={80} height={80} viewBox="0 0 80 80">
        <circle cx={40} cy={40} r={radius} fill="none" stroke="#1e293b" strokeWidth={8} />
        <circle
          cx={40} cy={40} r={radius}
          fill="none"
          stroke={colour}
          strokeWidth={8}
          strokeDasharray={`${circ} ${circ}`}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 40 40)"
          style={{ transition: 'stroke-dashoffset 0.8s ease' }}
        />
        <text x={40} y={45} textAnchor="middle" fontSize={13} fontWeight="bold" fill="white">
          {value.toFixed(0)}%
        </text>
      </svg>
      <span className="text-xs text-slate-400">{label}</span>
    </div>
  );
}

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-slate-800/50 rounded-xl p-4 border border-white/5">
      <p className="text-xs text-slate-500 uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold text-white mt-1">{value}</p>
      {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
    </div>
  );
}

export default function MetricCards({ analysis, selectedMove }: Props) {
  const { accuracy_white, accuracy_black, acpl_white, acpl_black, opening_name, moves } = analysis;

  // Classification counts
  const counts: Record<string, number> = {};
  if (moves) {
    for (const m of moves) {
      const c = m.classification ?? 'Unknown';
      counts[c] = (counts[c] ?? 0) + 1;
    }
  }

  return (
    <div className="space-y-4">
      {/* Opening Card */}
      <div className="bg-slate-900/60 rounded-xl border border-white/10 p-4">
        <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">Opening</p>
        <p className="text-base font-semibold text-white">{opening_name ?? '—'}</p>
      </div>

      {/* Accuracy */}
      <div className="bg-slate-900/60 rounded-xl border border-white/10 p-4">
        <p className="text-xs text-slate-500 uppercase tracking-wide mb-3">Accuracy</p>
        <div className="flex justify-around">
          <AccuracyRing value={accuracy_white ?? 0} label="White" colour="#60a5fa" />
          <AccuracyRing value={accuracy_black ?? 0} label="Black" colour="#a78bfa" />
        </div>
      </div>

      {/* ACPL */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard
          label="Avg CPL (White)"
          value={(acpl_white ?? 0).toFixed(1)}
          sub="centipawns lost per move"
        />
        <StatCard
          label="Avg CPL (Black)"
          value={(acpl_black ?? 0).toFixed(1)}
          sub="centipawns lost per move"
        />
      </div>

      {/* Move classification summary */}
      {moves && (
        <div className="bg-slate-900/60 rounded-xl border border-white/10 p-4">
          <p className="text-xs text-slate-500 uppercase tracking-wide mb-3">Move Breakdown</p>
          <div className="space-y-1.5">
            {[
              { label: 'Best Moves',  key: 'Best Move',  colour: '#22c55e' },
              { label: 'Excellent',   key: 'Excellent',  colour: '#86efac' },
              { label: 'Good',        key: 'Good',       colour: '#93c5fd' },
              { label: 'Inaccuracy',  key: 'Inaccuracy', colour: '#fde047' },
              { label: 'Mistake',     key: 'Mistake',    colour: '#fb923c' },
              { label: 'Blunder',     key: 'Blunder',    colour: '#ef4444' },
              { label: 'Missed Win',  key: 'Missed Win', colour: '#a855f7' },
            ].map(({ label, key, colour }) => {
              const count = counts[key] ?? 0;
              const pct   = moves.length > 0 ? (count / moves.length) * 100 : 0;
              return (
                <div key={key} className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ background: colour }} />
                  <span className="text-xs text-slate-400 flex-1">{label}</span>
                  <span className="text-xs font-semibold text-white w-5 text-right">{count}</span>
                  <div className="w-20 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${pct}%`, background: colour }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Selected move details */}
      {selectedMove && (
        <div className="bg-slate-900/60 rounded-xl border border-white/10 p-4 space-y-2">
          <p className="text-xs text-slate-500 uppercase tracking-wide">Selected Move</p>
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold text-white">{selectedMove.san_move}</span>
            {selectedMove.classification && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-700 text-slate-300">
                {selectedMove.classification}
              </span>
            )}
          </div>
          {selectedMove.best_move && selectedMove.best_move !== selectedMove.uci_move && (
            <p className="text-sm text-slate-400">
              Best: <span className="text-blue-400 font-mono">{selectedMove.best_move}</span>
            </p>
          )}
          {selectedMove.principal_variation && (
            <p className="text-xs text-slate-500 font-mono break-all">
              PV: {selectedMove.principal_variation}
            </p>
          )}
          <p className="text-xs text-slate-500">
            CPL: <span className="text-white">{selectedMove.centipawn_loss ?? 0}</span>
            &nbsp;· Depth: <span className="text-white">{selectedMove.search_depth ?? '—'}</span>
          </p>
        </div>
      )}
    </div>
  );
}
