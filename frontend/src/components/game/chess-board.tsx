'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Chess, Square } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { useGameStore } from '@/store/game';
import { makeMove } from '@/lib/game-api';
import { getEngineMove } from '@/lib/engine-api';
import { toast } from 'sonner';
import { useMutation } from '@tanstack/react-query';
import EvaluationBar from './evaluation-bar';

const darkSquareStyle = { backgroundColor: '#476378' };
const lightSquareStyle = { backgroundColor: '#b4c9cc' };

const PromotionDialog = ({ onSelect, onCancel, color }: { onSelect: (p: string) => void, onCancel: () => void, color: 'w' | 'b' }) => (
  <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm rounded-lg">
    <div className="bg-slate-800 p-4 rounded-xl shadow-2xl border border-slate-700 flex flex-col items-center">
      <h3 className="text-white font-semibold mb-4">Promote to:</h3>
      <div className="flex gap-2">
        {['q', 'r', 'b', 'n'].map((p) => {
          const pieceChar = color === 'w' 
            ? { q: '♕', r: '♖', b: '♗', n: '♘' }[p]
            : { q: '♛', r: '♜', b: '♝', n: '♞' }[p];
          return (
            <button key={p} onClick={() => onSelect(p)} className="w-12 h-12 bg-slate-700 hover:bg-slate-600 rounded flex items-center justify-center text-3xl text-white transition-colors">
              {pieceChar}
            </button>
          );
        })}
      </div>
      <button onClick={onCancel} className="mt-4 text-sm text-slate-400 hover:text-white">Cancel</button>
    </div>
  </div>
);

const ChessBoardComponent = () => {
  const { 
    activeGame, orientation, showCoordinates, addMove, setActiveGame, 
    isEngineThinking, setEngineThinking, engineDifficulty, setEvaluation
  } = useGameStore();

  
  // Local game instance for instant UI updates and legal move highlighting
  const [game, setGame] = useState(new Chess());
  const [moveFrom, setMoveFrom] = useState<Square | null>(null);
  const [rightClickedSquares, setRightClickedSquares] = useState<Record<string, React.CSSProperties>>({});
  const [optionSquares, setOptionSquares] = useState<Record<string, React.CSSProperties>>({});
  const [checkSquare, setCheckSquare] = useState<string | null>(null);
  const [promotionParams, setPromotionParams] = useState<{ source: Square; target: Square; color: 'w' | 'b' } | null>(null);

  const customSquareStyles = useMemo(() => {
    const styles = { ...optionSquares, ...rightClickedSquares };
    if (checkSquare) {
      styles[checkSquare] = { backgroundColor: 'rgba(255, 0, 0, 0.6)' };
    }
    return styles;
  }, [optionSquares, rightClickedSquares, checkSquare]);

  // Sync local chess.js instance with backend FEN
  useEffect(() => {
    if (activeGame?.fen && activeGame.fen !== game.fen()) {
      const newGame = new Chess();
      try {
        newGame.load(activeGame.fen);
        setGame(newGame);
      } catch (e) {
        console.error("Invalid FEN from server", e);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeGame?.fen]);

  // Update check square when game changes
  useEffect(() => {
    if (game.isCheck()) {
      const turn = game.turn();
      const board = game.board();
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const piece = board[r][c];
          if (piece && piece.type === 'k' && piece.color === turn) {
            setCheckSquare(piece.square);
            return;
          }
        }
      }
    } else {
      setCheckSquare(null);
    }
  }, [game]);

  const engineMutation = useMutation({
    mutationFn: async (fen: string) => {
      setEngineThinking(true);
      return getEngineMove(fen, engineDifficulty);
    },
    onSuccess: async (data) => {
      setEvaluation(data.evaluation);
      // Apply the engine's move via the move API to keep history in sync
      const moveResult = await makeMove(activeGame!.id, data.best_move);
      addMove(moveResult);
      // Update the local board to reflect the engine's move
      const afterEngine = new Chess();
      afterEngine.load(moveResult.fen_after);
      setGame(afterEngine);
      // Update activeGame status so we detect checkmate/stalemate
      setActiveGame({ ...activeGame!, fen: moveResult.fen_after });
      setEngineThinking(false);
    },
    onError: () => {
      toast.error('Engine failed to move');
      setEngineThinking(false);
    }
  });

  const moveMutation = useMutation({
    mutationFn: async ({ source, target, promotion }: { source: string, target: string, promotion?: string }) => {
      if (!activeGame) throw new Error('No active game');
      
      const piece = game.get(source as Square);
      let isPromotion = false;
      if (!promotion) {
        isPromotion = piece?.type === 'p' && ((piece.color === 'w' && target[1] === '8') || (piece.color === 'b' && target[1] === '1'));
      }
        
      const uciMove = `${source}${target}${promotion ? promotion : (isPromotion ? 'q' : '')}`;
      return makeMove(activeGame.id, uciMove);
    },
    onSuccess: (newMove) => {
      addMove(newMove);
      // Update the store's fen so future moves use the correct position
      setActiveGame({ ...activeGame!, fen: newMove.fen_after });
      
      // Trigger engine reply only if the game is not over
      const checkGameOver = new Chess();
      checkGameOver.load(newMove.fen_after);
      if (!checkGameOver.isGameOver()) {
        engineMutation.mutate(newMove.fen_after);
      }
    },
    onError: () => {
      toast.error('Move failed — reverting board.');
      if (activeGame) {
        const reverted = new Chess();
        reverted.load(activeGame.fen);
        setGame(reverted);
      }
    }
  });

  const getMoveOptions = useCallback((square: Square) => {
    const moves = game.moves({
      square,
      verbose: true,
    });
    if (moves.length === 0) {
      setOptionSquares({});
      return false;
    }
    
    const newSquares: Record<string, React.CSSProperties> = {};
    moves.forEach((move) => {
      newSquares[move.to] = {
        background:
          game.get(move.to as Square) &&
          game.get(move.to as Square)?.color !== game.get(square)?.color
            ? 'radial-gradient(circle, rgba(0,0,0,.1) 85%, transparent 85%)'
            : 'radial-gradient(circle, rgba(0,0,0,.1) 25%, transparent 25%)',
        borderRadius: '50%',
      };
    });
    newSquares[square] = {
      background: 'rgba(255, 255, 0, 0.4)',
    };
    setOptionSquares(newSquares);
    return true;
  }, [game]);

  const handlePromotionSelect = useCallback((piece: string) => {
    if (!promotionParams) return;
    const { source, target } = promotionParams;
    const gameCopy = new Chess(game.fen());
    
    try {
      const move = gameCopy.move({ from: source, to: target, promotion: piece });
      if (move) {
        setGame(gameCopy);
        setMoveFrom(null);
        setOptionSquares({});
        setPromotionParams(null);
        moveMutation.mutate({ source, target, promotion: piece });
      }
    } catch (e) {
      toast.error('Invalid promotion move');
      setPromotionParams(null);
    }
  }, [promotionParams, game, moveMutation]);

  const onSquareClick = useCallback(({ square }: { square: string }) => {
    if (activeGame?.status !== 'ACTIVE' || isEngineThinking) return;

    setRightClickedSquares({});
    const toSquare = square as Square;

    // from square
    if (!moveFrom) {
      const hasMoveOptions = getMoveOptions(toSquare);
      if (hasMoveOptions) setMoveFrom(toSquare);
      return;
    }

    // to square
    const gameCopy = new Chess(game.fen());
    const piece = gameCopy.get(moveFrom);
    const isPromotion =
      piece?.type === 'p' &&
      ((piece.color === 'w' && toSquare[1] === '8') || (piece.color === 'b' && toSquare[1] === '1'));

    if (isPromotion) {
      setPromotionParams({ source: moveFrom, target: toSquare, color: piece.color });
      setOptionSquares({});
      return;
    }

    const moveObj: { from: string; to: string } = { from: moveFrom, to: toSquare };

    let move;
    try {
      move = gameCopy.move(moveObj);
    } catch {
      // invalid move
      const hasMoveOptions = getMoveOptions(toSquare);
      if (hasMoveOptions) setMoveFrom(toSquare);
      return;
    }

    if (move) {
      setGame(gameCopy);
      setMoveFrom(null);
      setOptionSquares({});
      moveMutation.mutate({ source: moveFrom, target: toSquare });
    }
  }, [activeGame?.status, isEngineThinking, game, moveFrom, getMoveOptions, moveMutation]);

  const onDrop = useCallback(({ sourceSquare, targetSquare }: { sourceSquare: string; targetSquare: string | null }) => {
    if (activeGame?.status !== 'ACTIVE' || isEngineThinking || !targetSquare) {
      return false;
    }

    const from = sourceSquare as Square;
    const to = targetSquare as Square;
    const gameCopy = new Chess(game.fen());
    const piece = gameCopy.get(from);
    const isPromotion =
      piece?.type === 'p' &&
      ((piece.color === 'w' && to[1] === '8') || (piece.color === 'b' && to[1] === '1'));

    if (isPromotion) {
      // Check if move is otherwise legal
      try {
        const testGame = new Chess(game.fen());
        testGame.move({ from, to, promotion: 'q' });
        setPromotionParams({ source: from, target: to, color: piece.color });
        setOptionSquares({});
        return false; // Snap back visually until promotion is selected
      } catch {
        return false;
      }
    }

    try {
      const moveObj: { from: string; to: string } = { from, to };

      const move = gameCopy.move(moveObj);
      if (!move) {
         return false;
      }
      setGame(gameCopy);
      setMoveFrom(null);
      setOptionSquares({});
      
      moveMutation.mutate({ source: from, target: to });
      return true;
    } catch (err: unknown) {
      return false;
    }
  }, [activeGame?.status, isEngineThinking, game, moveMutation]);

  const onSquareRightClick = useCallback(({ square }: { square: string }) => {
    const colour = 'rgba(0, 0, 255, 0.4)';
    setRightClickedSquares((prev) => {
      if (prev[square] && prev[square].backgroundColor === colour) {
        // Remove the square from the record
        const { [square]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [square]: { backgroundColor: colour } };
    });
  }, []);

  if (!activeGame) {
    return <div className="w-full aspect-square bg-gray-800 rounded-lg animate-pulse" />;
  }

  return (
    <div className="w-full max-w-[650px] mx-auto rounded-xl overflow-hidden shadow-2xl ring-1 ring-white/10 flex relative">
      
      <div className="mr-2">
        <EvaluationBar />
      </div>
      
      <div className="flex-1 relative">


        {promotionParams && (
          <PromotionDialog 
            color={promotionParams.color}
            onSelect={handlePromotionSelect} 
            onCancel={() => setPromotionParams(null)} 
          />
        )}
        
        <Chessboard
          options={{
            id: 'ChessMentorBoard',
            animationDurationInMs: 200,
            boardOrientation: orientation,
            position: game.fen(),
            onPieceDrop: onDrop,
            onSquareClick: onSquareClick,
            onSquareRightClick: onSquareRightClick,
            showNotation: showCoordinates,
            squareStyles: customSquareStyles,
            darkSquareStyle: darkSquareStyle,
            lightSquareStyle: lightSquareStyle,
          }}
        />
      </div>
    </div>
  );
};

export default React.memo(ChessBoardComponent);

