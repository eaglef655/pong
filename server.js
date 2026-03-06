/**
 * Pong multiplayer server — serves the game and WebSocket on one port.
 * Run: node server.js  →  open http://localhost:8765 in two tabs.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');

const PORT = process.env.PORT || 8765;
const PADDLE_HEIGHT = 70;
const PADDLE_WIDTH = 12;
const BALL_R = 8;
const BALL_SPEED = 5;
const WIN_SCORE = 7;
const COURT_W = 640;
const COURT_H = 400;
const TICK_MS = 1000 / 60;

const server = http.createServer((req, res) => {
  const url = req.url === '/' ? '/index.html' : req.url;
  const file = path.join(__dirname, url.split('?')[0]);
  const ext = path.extname(file);
  const types = {
    '.html': 'text/html',
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.ico': 'image/x-icon'
  };
  fs.readFile(file, (err, data) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(500);
      res.end('Server error');
      return;
    }
    res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

const wss = new WebSocket.Server({ server, path: '/ws' });

let state = {
  player1: null,
  player2: null,
  running: false,
  paddle1Y: COURT_H / 2 - PADDLE_HEIGHT / 2,
  paddle2Y: COURT_H / 2 - PADDLE_HEIGHT / 2,
  ballX: COURT_W / 2,
  ballY: COURT_H / 2,
  ballVx: 0,
  ballVy: 0,
  score1: 0,
  score2: 0
};

function resetBall(serveLeft) {
  state.ballX = COURT_W / 2;
  state.ballY = COURT_H / 2;
  const angle = (Math.random() * 0.6 - 0.3) * Math.PI;
  const dir = serveLeft ? -1 : 1;
  state.ballVx = dir * BALL_SPEED * Math.cos(angle);
  state.ballVy = BALL_SPEED * Math.sin(angle);
}

function broadcast(obj) {
  const msg = JSON.stringify(obj);
  if (state.player1 && state.player1.readyState === 1) state.player1.send(msg);
  if (state.player2 && state.player2.readyState === 1) state.player2.send(msg);
}

function gameTick() {
  if (!state.running || (!state.player1 || state.player1.readyState !== 1) || (!state.player2 || state.player2.readyState !== 1)) {
    return;
  }
  state.ballX += state.ballVx;
  state.ballY += state.ballVy;
  if (state.ballY <= BALL_R || state.ballY >= COURT_H - BALL_R) state.ballVy *= -1;
  const left = 20 + PADDLE_WIDTH;
  const right = COURT_W - 20 - PADDLE_WIDTH;
  if (state.ballX <= left + BALL_R && state.ballY >= state.paddle1Y && state.ballY <= state.paddle1Y + PADDLE_HEIGHT) {
    state.ballX = left + BALL_R;
    state.ballVx *= -1.05;
  }
  if (state.ballX >= right - BALL_R && state.ballY >= state.paddle2Y && state.ballY <= state.paddle2Y + PADDLE_HEIGHT) {
    state.ballX = right - BALL_R;
    state.ballVx *= -1.05;
  }
  if (state.ballX < 0) {
    state.score2++;
    resetBall(false);
  }
  if (state.ballX > COURT_W) {
    state.score1++;
    resetBall(true);
  }
  if (state.score1 >= WIN_SCORE || state.score2 >= WIN_SCORE) {
    state.running = false;
    broadcast({ type: 'winner', player: state.score1 >= WIN_SCORE ? 1 : 2 });
    return;
  }
  broadcast({
    type: 'state',
    paddle1Y: state.paddle1Y,
    paddle2Y: state.paddle2Y,
    ballX: state.ballX,
    ballY: state.ballY,
    ballVx: state.ballVx,
    ballVy: state.ballVy,
    score1: state.score1,
    score2: state.score2
  });
}

setInterval(gameTick, TICK_MS);

wss.on('connection', (ws) => {
  let joinedSent = false;
  const sendJoined = (payload) => {
    if (ws.readyState === 1) {
      ws.send(JSON.stringify(payload));
      joinedSent = true;
    }
  };

  if (!state.player1) {
    state.player1 = ws;
  } else if (!state.player2) {
    state.player2 = ws;
  } else {
    ws.send(JSON.stringify({ type: 'full' }));
    ws.close();
    return;
  }

  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data.toString());

      if (!joinedSent) {
        const player = ws === state.player1 ? 1 : 2;
        const waiting = player === 1 && !state.player2;
        sendJoined({ type: 'joined', player: player, waiting: waiting });
        if (state.player1 && state.player2 && state.player1.readyState === 1 && state.player2.readyState === 1) {
          state.player1.send(JSON.stringify({ type: 'ready' }));
          state.player2.send(JSON.stringify({ type: 'ready' }));
        }
        if (msg.type === 'hello') return;
      }

      if (msg.type === 'paddle') {
        const y = Math.max(0, Math.min(COURT_H - PADDLE_HEIGHT, msg.y));
        if (ws === state.player1) state.paddle1Y = y;
        else if (ws === state.player2) state.paddle2Y = y;
        return;
      }
      if (msg.type === 'start') {
        if (state.player1 && state.player2 && state.player1.readyState === 1 && state.player2.readyState === 1 && !state.running) {
          state.score1 = 0;
          state.score2 = 0;
          state.paddle1Y = COURT_H / 2 - PADDLE_HEIGHT / 2;
          state.paddle2Y = COURT_H / 2 - PADDLE_HEIGHT / 2;
          resetBall(Math.random() > 0.5);
          state.running = true;
          broadcast({ type: 'start' });
        }
      }
    } catch (_) {}
  });

  ws.on('close', () => {
    if (ws === state.player1) state.player1 = null;
    if (ws === state.player2) state.player2 = null;
    state.running = false;
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('Pong server: http://localhost:' + PORT);
  console.log('On this network others can use: http://<this-PC-IP>:' + PORT);
  console.log('Open in two browser tabs → Online 2P → both click Join → Start game.');
});
