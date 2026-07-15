import { Chess } from 'chess.js';

const game = new Chess();
try {
  const m = game.move({ from: 'e2', to: 'e4' });
  console.log("Move success:", m);
} catch (e) {
  console.log("Move failed:", e);
}
