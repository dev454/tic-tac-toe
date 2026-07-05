# Tic Tac Toe

Real-time multiplayer tic-tac-toe in the browser, powered by WebSockets.

## How to Play

1. Open the game and click **Find Game** — you'll be matched with the next available player.
2. X always goes first. Take turns clicking empty cells to place your symbol.
3. First to get three in a row (across, down, or diagonal) wins. If the board fills with no winner, it's a draw.
4. Click **Play Again** after a game ends to jump back into the queue.

## Tech Stack

- **Node.js** — server runtime
- **Express** — serves static files
- **Socket.io** — real-time bidirectional communication
- **HTML / CSS / JavaScript** — no frontend framework

## Run Locally

```bash
git clone <repo-url>
cd tic-tac-toe
npm install
node server.js
```

Open [http://localhost:3000](http://localhost:3000) in two browser tabs to play against yourself.

## How It Works

The server holds all game state — the board, whose turn it is, and active rooms. The client is just a view.

When two players click **Find Game**, the server pairs them into a private Socket.io room and assigns symbols randomly. Each move is sent from the client to the server via WebSocket; the server validates it, updates the game state, and broadcasts the result to both players. This means neither client can cheat by manipulating the board directly.

If a player disconnects mid-game, their opponent is notified immediately via the `opponent-left` event.
