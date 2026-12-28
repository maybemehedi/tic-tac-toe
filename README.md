# Tic-Tac-Toe

Online two-player Tic-Tac-Toe. Create a room, share the code with a friend, and play in real time. Also includes in-game chat with emojis, an instant rematch, and a bot to play against.

## Features

- Enter your name and create a room, or join with a 4-character code
- Real-time moves, win and draw detection
- Instant rematch with the same opponent
- Chat with emojis
- Play against a bot

## Run locally

Requires Node.js 18 or newer. No `npm install` needed.

```bash
npm start
```

Open http://localhost:3000 in your browser. To play against yourself, open a second tab.

To play with someone on the same Wi-Fi, they can open `http://YOUR-COMPUTER-IP:3000`.

## Deploy

Use a host that runs a long-lived Node.js server, with the start command `npm start`.
Rooms are stored in memory, so run a single instance. A restart clears all rooms.

## Project files

- `server.js`: HTTP server, room handling, and real-time updates (Server-Sent Events)
- `index.html`: the whole UI, game logic, and bot
- `package.json`: start script
