'use client';

import { MoveAnalysis } from '@/lib/analysis-api';

interface Props {
  moves: MoveAnalysis[];
}

// Map classification → colour used on the graph dot
const classColour: Record<string, string> = {
  'Best Move':   '#22c55e',
  'Excellent':   '#86efac',
  'Good':        '#93c5fd',
  'Inaccuracy':  '#fde047',
  'Mistake':     '#fb923c',
  'Blunder':     '#ef4444',
  'Missed Win':  '#a855f7',
};

export default function EvaluationGraph({ moves }: Props) {
  if (!moves || moves.length === 0) return null;

  const WIDTH  = 600;
  const HEIGHT = 180;
  const PAD    = 16;

  const evals = moves.map(m => m.evaluation ?? 0);
  const clamp = (v: number) => Math.max(-800, Math.min(800, v));

  const xs = evals.map((_, i) => PAD + (i / Math.max(evals.length - 1, 1)) * (WIDTH - 2 * PAD));
  const ys = evals.map(v => {
    const clamped = clamp(v);
    // 0 eval → middle; +800 → top PAD; -800 → bottom HEIGHT-PAD
    return (HEIGHT / 2) - (clamped / 800) * (HEIGHT / 2 - PAD);
  });

  // Build SVG polyline points
  const whitePoints = xs.map((x, i) => `${x},${ys[i]}`).join(' ');

  // Zero line y
  const zeroY = HEIGHT / 2;

  // Build shaded area path: above zero = white-tinted, below zero = black-tinted
  const buildArea = (above: boolean) => {
    const pts = xs.map((x, i) => {
      const y = ys[i];
      if (above) return `${x},${Math.min(y, zeroY)}`;
      return `${x},${Math.max(y, zeroY)}`;
    });
    const first = `M ${xs[0]},${zeroY}`;
    const last  = `L ${xs[xs.length - 1]},${zeroY}`;
    return `${first} L ${pts.join(' L ')} ${last} Z`;
  };

  return (
    <div className="w-full bg-slate-900/60 rounded-xl border border-white/10 p-4">
      <h3 className="text-sm font-semibold text-slate-300 mb-3">Evaluation Graph</h3>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full h-auto"
        style={{ display: 'block' }}
      >
        {/* Background */}
        <rect x={0} y={0} width={WIDTH} height={HEIGHT} fill="#0f172a" rx={8} />

        {/* White advantage (above zero) */}
        <path d={buildArea(true)} fill="rgba(255,255,255,0.15)" />
        {/* Black advantage (below zero) */}
        <path d={buildArea(false)} fill="rgba(0,0,0,0.4)" />

        {/* Zero line */}
        <line
          x1={PAD} y1={zeroY} x2={WIDTH - PAD} y2={zeroY}
          stroke="rgba(255,255,255,0.2)" strokeWidth={1} strokeDasharray="4 4"
        />

        {/* Evaluation line */}
        <polyline
          points={whitePoints}
          fill="none"
          stroke="#60a5fa"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Move dots coloured by classification */}
        {moves.map((m, i) => (
          <circle
            key={m.id}
            cx={xs[i]}
            cy={ys[i]}
            r={4}
            fill={classColour[m.classification ?? ''] ?? '#94a3b8'}
            stroke="#0f172a"
            strokeWidth={1.5}
          />
        ))}
      </svg>

      {/* Legend */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3">
        {Object.entries(classColour).map(([label, colour]) => (
          <span key={label} className="flex items-center gap-1 text-xs text-slate-400">
            <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ background: colour }} />
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
