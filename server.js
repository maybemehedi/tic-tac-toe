const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const rooms = new Map();

const clean = (v, max) => String(v || '').trim().slice(0, max);

function newCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do code = Array.from({ length: 4 }, () => chars[crypto.randomInt(chars.length)]).join('');
  while (rooms.has(code));
  return code;
}

function addPlayer(room, name) {
  const mark = room.players.some(p => p.mark === 'X') ? 'O' : 'X';
  const player = { token: crypto.randomUUID(), name, mark, stream: null, timer: null };
  room.players.push(player);
  expire(room, player, 30000); // removed if the browser never connects
  return player;
}

function newGame(room) {
  room.board = Array(9).fill('');
  room.turn = room.starter;
  room.result = null; // 'X', 'O' or 'draw'
  room.rematch = new Set();
}

function send(player, event, data) {
  if (player.stream) player.stream.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function broadcast(room) {
  const state = {
    code: room.code, board: room.board, turn: room.turn, result: room.result,
    players: room.players.map(p => ({ name: p.name, mark: p.mark })),
    rematch: [...room.rematch],
  };
  room.players.forEach(p => send(p, 'state', state));
}

function expire(room, player, ms) {
  clearTimeout(player.timer);
  player.timer = setTimeout(() => leave(room, player), ms);
}

function leave(room, player) {
  clearTimeout(player.timer);
  if (!room.players.includes(player)) return;
  room.players = room.players.filter(p => p !== player);
  if (player.stream) player.stream.end();
  if (!room.players.length) return rooms.delete(room.code);
  room.starter = 'X';
  newGame(room);
  room.players.forEach(p => send(p, 'left', { name: player.name }));
  broadcast(room);
}

const actions = {
  create({ name }) {
    const room = { code: newCode(), players: [], starter: 'X' };
    newGame(room);
    rooms.set(room.code, room);
    const p = addPlayer(room, name);
    return { code: room.code, token: p.token };
  },
  join({ name, code }) {
    const room = rooms.get(code);
    if (!room) return { error: 'Room not found. Check the code.' };
    if (room.players.length >= 2) return { error: 'This room is full.' };
    const p = addPlayer(room, name);
    broadcast(room);
    return { code, token: p.token };
  },
  move({ room, player, cell }) {
    if (room.players.length < 2 || room.result || room.turn !== player.mark) return {};
    if (!Number.isInteger(cell) || room.board[cell] !== '') return {};
    room.board[cell] = player.mark;
    if (LINES.some(l => l.every(i => room.board[i] === player.mark))) room.result = player.mark;
    else if (room.board.every(Boolean)) room.result = 'draw';
    else room.turn = player.mark === 'X' ? 'O' : 'X';
    broadcast(room);
    return {};
  },
  rematch({ room, player }) {
    if (!room.result) return {};
    room.rematch.add(player.mark);
    if (room.rematch.size === 2) {
      room.starter = room.starter === 'X' ? 'O' : 'X';
      newGame(room);
    }
    broadcast(room);
    return {};
  },
  chat({ room, player, text }) {
    text = clean(text, 200);
    if (text) room.players.forEach(p => send(p, 'chat', { mark: player.mark, name: player.name, text }));
    return {};
  },
  leave({ room, player }) {
    leave(room, player);
    return {};
  },
};

function find(code, token) {
  const room = rooms.get(code);
  const player = room && room.players.find(p => p.token === token);
  return player ? { room, player } : null;
}

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (req.method === 'GET' && url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return fs.createReadStream(path.join(__dirname, 'index.html')).pipe(res);
  }

  if (req.method === 'GET' && url.pathname === '/events') {
    const found = find(url.searchParams.get('code'), url.searchParams.get('token'));
    if (!found) return json(res, 404, { error: 'Session ended' });
    const { room, player } = found;
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'X-Accel-Buffering': 'no' });
    clearTimeout(player.timer);
    player.stream = res;
    const ping = setInterval(() => res.write(': ping\n\n'), 20000);
    req.on('close', () => {
      clearInterval(ping);
      if (player.stream !== res) return;
      player.stream = null;
      if (room.players.includes(player)) expire(room, player, 10000); // time to reconnect
    });
    return broadcast(room);
  }

  const name = url.pathname.slice(5);
  if (req.method === 'POST' && url.pathname.startsWith('/api/') && Object.hasOwn(actions, name)) {
    let body = '';
    req.on('data', c => { body += c; if (body.length > 2000) req.destroy(); });
    req.on('end', () => {
      let data;
      try { data = JSON.parse(body) || {}; } catch { return json(res, 400, { error: 'Bad request' }); }
      if (name === 'create' || name === 'join') {
        const input = { name: clean(data.name, 14), code: clean(data.code, 4).toUpperCase() };
        if (!input.name) return json(res, 200, { error: 'Enter your name first.' });
        return json(res, 200, actions[name](input));
      }
      const found = find(data.code, data.token);
      if (!found) return json(res, 404, { error: 'Session ended' });
      json(res, 200, actions[name]({ ...found, cell: data.cell, text: data.text }));
    });
    return;
  }

  json(res, 404, { error: 'Not found' });
}).listen(PORT, () => console.log(`Open http://localhost:${PORT}`));
