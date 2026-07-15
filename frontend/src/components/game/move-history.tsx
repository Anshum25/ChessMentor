'use client';

import { useGameStore } from '@/store/game';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useEffect, useRef } from 'react';

export default function MoveHistory() {
  const { moves } = useGameStore();
  const bottomRef = useRef<HTMLDivElement>(null);

  // Group moves into pairs (White, Black)
  const movePairs = [];
  for (let i = 0; i < moves.length; i += 2) {
    movePairs.push([moves[i], moves[i + 1]]);
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [moves]);

  return (
    <div className="flex flex-col h-[400px] w-full bg-slate-900/50 backdrop-blur-md rounded-xl border border-white/10 overflow-hidden">
      <div className="p-3 border-b border-white/10 bg-slate-900/80">
        <h3 className="font-semibold text-sm text-slate-200">Move History</h3>
      </div>
      <ScrollArea className="flex-1 p-4">
        {movePairs.length === 0 ? (
          <p className="text-sm text-slate-500 text-center mt-4">No moves yet</p>
        ) : (
          <div className="grid grid-cols-[3rem_1fr_1fr] gap-2 text-sm">
            {movePairs.map((pair, idx) => (
              <div key={idx} className="contents group">
                <div className="text-slate-500 py-1">{idx + 1}.</div>
                <div className="py-1 px-2 rounded bg-slate-800/50 text-slate-200 hover:bg-slate-700/50 transition-colors cursor-pointer">
                  {pair[0].san_move}
                </div>
                {pair[1] ? (
                  <div className="py-1 px-2 rounded bg-slate-800/50 text-slate-200 hover:bg-slate-700/50 transition-colors cursor-pointer">
                    {pair[1].san_move}
                  </div>
                ) : (
                  <div />
                )}
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
