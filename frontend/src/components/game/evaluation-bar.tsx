'use client';

import { useGameStore } from '@/store/game';

export default function EvaluationBar() {
  const { evaluation, orientation } = useGameStore();

  // evaluation is in centipawns (e.g. 100 = 1 pawn advantage for white).
  // Cap the visual bar between -1000 and 1000 for standard display, 
  // or use a formula to make it non-linear.
  const cappedEval = Math.max(-1000, Math.min(1000, evaluation));
  
  // Calculate percentage (50% is 0, 100% is +1000, 0% is -1000)
  // Positive evaluation means white is winning, negative means black is winning
  const whitePercentage = 50 + (cappedEval / 1000) * 50;

  // If orientation is black, flip the bar visually so "my side" is at the bottom.
  // We'll just set the flex direction in the wrapper.
  const isWhiteBottom = orientation === 'white';

  return (
    <div className={`w-8 h-[600px] bg-[#403D39] rounded-md overflow-hidden flex ${isWhiteBottom ? 'flex-col-reverse' : 'flex-col'}`}>
      <div 
        className="w-full bg-[#E8E6E3] transition-all duration-500 ease-in-out relative flex items-center justify-center"
        style={{ height: `${whitePercentage}%` }}
      >
        {evaluation > 0 && (
          <span className="text-xs font-bold text-black absolute top-1">{ (evaluation / 100).toFixed(1) }</span>
        )}
      </div>
      <div 
        className="w-full bg-[#403D39] transition-all duration-500 ease-in-out relative flex items-center justify-center"
        style={{ height: `${100 - whitePercentage}%` }}
      >
        {evaluation < 0 && (
          <span className="text-xs font-bold text-white absolute bottom-1">{ Math.abs(evaluation / 100).toFixed(1) }</span>
        )}
      </div>
    </div>
  );
}
