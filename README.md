# Tic-Tac-Toe

Real-time two-player Tic-Tac-Toe. Create a room, share the code with a friend, and play together in the browser. Includes an in-game chat with emojis, an instant rematch, and a bot for solo play.

## Features

- Choose a name, then create a room or join one with a 4-character code
- Real-time moves with win and draw detection
- Instant rematch with the same opponent
- Chat with emojis
- Play against a bot

## Run locally

Requires Node.js 18 or newer. No `npm install` needed.

```bash
npm start
```

## Deploy

Use a host that runs a long-lived Node.js server, with the start command `npm start`.
Rooms are stored in memory, so run a single instance. A restart clears all rooms.

## Project structure

| File | Purpose |
| --- | --- |
| `server.js` | HTTP server, room handling, and real-time updates (Server-Sent Events) |
| `index.html` | UI, game logic, and bot |
| `package.json` | Start script |
