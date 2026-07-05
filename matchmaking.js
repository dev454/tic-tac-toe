const TicTacToeGame = require('./game');

const waitingQueue = [];
const activeGames = new Map();   // roomId -> { game, players: { X: socket, O: socket } }
const socketRooms = new Map();   // socketId -> roomId

function addToQueue(socket, io) {
  if (waitingQueue.includes(socket) || socketRooms.has(socket.id)) return;

  if (waitingQueue.length > 0) {
    const opponent = waitingQueue.shift();

    const roomId = `room_${opponent.id}_${socket.id}`;
    const [symbolA, symbolB] = Math.random() < 0.5 ? ['X', 'O'] : ['O', 'X'];

    opponent.join(roomId);
    socket.join(roomId);

    const game = new TicTacToeGame();
    activeGames.set(roomId, {
      game,
      players: { [symbolA]: opponent, [symbolB]: socket },
    });
    socketRooms.set(opponent.id, roomId);
    socketRooms.set(socket.id, roomId);

    opponent.emit('game-start', { symbol: symbolA, roomId });
    socket.emit('game-start', { symbol: symbolB, roomId });
  } else {
    waitingQueue.push(socket);
    socket.emit('waiting');
  }
}

function removeFromQueue(socket) {
  const idx = waitingQueue.indexOf(socket);
  if (idx !== -1) waitingQueue.splice(idx, 1);
}

function handleDisconnect(socket, io) {
  removeFromQueue(socket);

  const roomId = socketRooms.get(socket.id);
  if (!roomId) return;

  const room = activeGames.get(roomId);
  if (room) {
    for (const player of Object.values(room.players)) {
      if (player.id !== socket.id) player.emit('opponent-left');
      socketRooms.delete(player.id);
    }
    activeGames.delete(roomId);
  }

  socketRooms.delete(socket.id);
}

module.exports = { addToQueue, removeFromQueue, handleDisconnect, activeGames, socketRooms };
