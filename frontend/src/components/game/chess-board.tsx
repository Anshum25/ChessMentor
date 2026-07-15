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
import { Loader2 } from 'lucide-react';

const darkSquareStyle = { backgroundColor: '#476378' };
const lightSquareStyle = { backgroundColor: '#b4c9cc' };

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

  const customSquareStyles = useMemo(() => {
    return { ...optionSquares, ...rightClickedSquares };
  }, [optionSquares, rightClickedSquares]);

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
    mutationFn: async ({ source, target }: { source: string, target: string }) => {
      if (!activeGame) throw new Error('No active game');
      
      const piece = game.get(source as Square);
      const isPromotion = 
        piece?.type === 'p' && 
        ((piece.color === 'w' && target[1] === '8') || (piece.color === 'b' && target[1] === '1'));
        
      const uciMove = `${source}${target}${isPromotion ? 'q' : ''}`;
      return makeMove(activeGame.id, uciMove);
    },
    onSuccess: (newMove) => {
      addMove(newMove);
      // Update the store's fen so future moves use the correct position
      setActiveGame({ ...activeGame!, fen: newMove.fen_after });
      // Trigger engine reply
      engineMutation.mutate(newMove.fen_after);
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

  const onSquareClick = useCallback((square: Square) => {
    if (activeGame?.status !== 'ACTIVE') return;

    setRightClickedSquares({});

    // from square
    if (!moveFrom) {
      const hasMoveOptions = getMoveOptions(square);
      if (hasMoveOptions) setMoveFrom(square);
      return;
    }

    // to square
    const gameCopy = new Chess(game.fen());
    const piece = gameCopy.get(moveFrom);
    const isPromotion = 
      piece?.type === 'p' && 
      ((piece.color === 'w' && square[1] === '8') || (piece.color === 'b' && square[1] === '1'));

    const moveObj: { from: string; to: string; promotion?: string } = { from: moveFrom, to: square };
    if (isPromotion) moveObj.promotion = 'q';

    let move;
    try {
      move = gameCopy.move(moveObj);
      const dbg = document.getElementById('debug-moves');
      if (dbg) dbg.innerText = 'Local move success: ' + moveObj.from + ' to ' + moveObj.to;
    } catch (e) {
      const dbg = document.getElementById('debug-moves');
      if (dbg) dbg.innerText = 'Local move error: ' + String(e);
      // invalid move
      const hasMoveOptions = getMoveOptions(square);
      if (hasMoveOptions) setMoveFrom(square);
      return;
    }

    if (move) {
      setGame(gameCopy);
      setMoveFrom(null);
      setOptionSquares({});
      moveMutation.mutate({ source: moveFrom, target: square });
    }
  }, [activeGame?.status, game, moveFrom, getMoveOptions, moveMutation]);

  const onDrop = useCallback((sourceSquare: Square, targetSquare: Square) => {
    console.log("onDrop called with", sourceSquare, "to", targetSquare);
    if (activeGame?.status !== 'ACTIVE' || isEngineThinking) {
      console.log("Game not active or engine thinking", activeGame?.status, isEngineThinking);
      return false;
    }

    const gameCopy = new Chess(game.fen());
    const piece = gameCopy.get(sourceSquare);
    const isPromotion = 
      piece?.type === 'p' && 
      ((piece.color === 'w' && targetSquare[1] === '8') || (piece.color === 'b' && targetSquare[1] === '1'));

    try {
      const moveObj: { from: string; to: string; promotion?: string } = { from: sourceSquare, to: targetSquare };
      if (isPromotion) moveObj.promotion = 'q';
      
      const move = gameCopy.move(moveObj);
      if (!move) {
         return false;
      }
      
      const dbg = document.getElementById('debug-moves');
      if (dbg) dbg.innerText = 'Drop success: ' + moveObj.from + ' to ' + moveObj.to;
      setGame(gameCopy);
      setMoveFrom(null);
      setOptionSquares({});
      moveMutation.mutate({ source: sourceSquare, target: targetSquare });
      return true;
    } catch (err: unknown) {
      const dbg = document.getElementById('debug-moves');
      if (dbg) dbg.innerText = 'Drop error: ' + String(err);
      const error = err as Error;
      toast.error(`Invalid move locally: ${error.message}`);
      return false;
    }
  }, [activeGame?.status, isEngineThinking, game, moveMutation]);

  const onSquareRightClick = useCallback((square: Square) => {
    const colour = 'rgba(0, 0, 255, 0.4)';
    setRightClickedSquares({
      ...rightClickedSquares,
      [square]:
        rightClickedSquares[square] && rightClickedSquares[square].backgroundColor === colour
          ? undefined
          : { backgroundColor: colour },
    });
  }, [rightClickedSquares]);

  if (!activeGame) {
    return <div className="w-full aspect-square bg-gray-800 rounded-lg animate-pulse" />;
  }

  return (
    <div className="w-full max-w-[650px] mx-auto rounded-xl overflow-hidden shadow-2xl ring-1 ring-white/10 flex relative">
      
      <div className="mr-2">
        <EvaluationBar />
      </div>
      
      <div className="flex-1 relative">
        {isEngineThinking && (
          <div className="absolute inset-0 z-10 bg-black/20 backdrop-blur-[1px] flex items-center justify-center rounded-lg">
            <div className="bg-slate-900/90 text-white px-4 py-2 rounded-full flex items-center shadow-lg border border-white/10">
              <Loader2 className="w-4 h-4 animate-spin mr-2 text-blue-400" />
              <span className="text-sm font-medium">Stockfish is thinking...</span>
            </div>
          </div>
        )}
        
        <Chessboard
          id="ChessMentorBoard"
          animationDuration={200}
          boardOrientation={orientation}
          position={game.fen()}
          onPieceDrop={onDrop}
          onSquareClick={onSquareClick}
          onSquareRightClick={onSquareRightClick}
          showBoardNotation={showCoordinates}
          customSquareStyles={customSquareStyles}
          customDarkSquareStyle={darkSquareStyle}
          customLightSquareStyle={lightSquareStyle}
        />
        <div className="mt-4 p-4 bg-slate-800 text-white rounded text-xs font-mono whitespace-pre-wrap">
          <div>DEBUG INFO:</div>
          <div>Turn: {game.turn()}</div>
          <div>FEN: {game.fen()}</div>
          <div>activeGame status: {activeGame?.status}</div>
          <div>isEngineThinking: {String(isEngineThinking)}</div>
          <div id="debug-moves"></div>
        </div>
      </div>
    </div>
  );
};

export default React.memo(ChessBoardComponent);
