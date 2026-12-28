# Yellow Tic-Tac-Toe

Online two-player Tic-Tac-Toe with room codes, chat with emoji, instant rematch and a bot mode.

## Run

Needs Node.js 18 or newer. No `npm install` needed.

    npm start

Open http://localhost:3000. To play against yourself, open a second tab.

On the same Wi-Fi, a friend can open `http://YOUR-PC-IP:3000`.

## Deploy

Use a host that runs a long-lived Node server, with start command `npm start`.
Rooms live in memory, so run a single instance. A restart clears all rooms.
