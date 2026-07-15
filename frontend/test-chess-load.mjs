import { Chess } from 'chess.js';

const game = new Chess();
try {
  game.load('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  const m = game.move({ from: 'e2', to: 'e4' });
  console.log("Move success:", m);
} catch (e) {
  console.log("Error:", e);
}
