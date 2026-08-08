import React from 'react';
import { Chess } from 'chess.js';

interface CapturedPiecesProps {
  fen: string;
  color: 'w' | 'b';
}

const STARTING_COUNTS = {
  p: 8, n: 2, b: 2, r: 2, q: 1
};

export default function CapturedPieces({ fen, color }: CapturedPiecesProps) {
  let game;
  try {
    game = new Chess(fen);
  } catch {
    game = new Chess();
  }
  
  const board = game.board();
  
  const currentCounts = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  const targetColor = color === 'w' ? 'b' : 'w'; 
  
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece && piece.color === targetColor && piece.type !== 'k') {
        currentCounts[piece.type]++;
      }
    }
  }

  const capturedPieces = [];
  for (const type of ['q', 'r', 'b', 'n', 'p'] as const) {
    const diff = STARTING_COUNTS[type] - currentCounts[type];
    for (let i = 0; i < diff; i++) {
      capturedPieces.push(type);
    }
  }

  if (capturedPieces.length === 0) return <div className="h-6" />;

  return (
    <div className="flex gap-0.5 h-6 items-center pl-2">
      {capturedPieces.map((type, i) => {
        const char = targetColor === 'b' 
          ? { q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }[type]
          : { q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' }[type];
          
        return (
          <span key={i} className="text-2xl leading-none text-slate-300 opacity-80" style={{ filter: targetColor === 'w' ? 'drop-shadow(0px 1px 1px rgba(0,0,0,0.8))' : 'none' }}>
            {char}
          </span>
        );
      })}
    </div>
  );
}
