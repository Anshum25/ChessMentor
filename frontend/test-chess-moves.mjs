import { Chess } from 'chess.js';

const game = new Chess();
try {
  const moves = game.moves({ square: 'e2', verbose: true });
  console.log("Moves for e2:", moves);
} catch (e) {
  console.log("Error getting moves:", e);
}
