const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { addToQueue, handleDisconnect, activeGames, socketRooms } = require('./matchmaking');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

io.on('connection', (socket) => {
  socket.on('find-game', () => {
    addToQueue(socket, io);
  });

  socket.on('make-move', ({ index }) => {
    const roomId = socketRooms.get(socket.id);
    if (!roomId) return;

    const room = activeGames.get(roomId);
    if (!room) return;

    // Derive symbol from the server's authoritative player map — never trust the client.
    const symbol = Object.keys(room.players).find(s => room.players[s].id === socket.id);
    if (!symbol) return;

    const result = room.game.makeMove(index, symbol);
    if (!result.valid) return;

    io.to(roomId).emit('move-made', { index, symbol, board: result.board });

    if (result.winner || result.isDraw) {
      io.to(roomId).emit('game-over', {
        winner: result.winner,
        isDraw: result.isDraw,
      });
      activeGames.delete(roomId);
      for (const player of Object.values(room.players)) socketRooms.delete(player.id);
    }
  });

  socket.on('disconnect', () => {
    handleDisconnect(socket, io);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT);
