const WebSocket = require('ws');

const PORT = process.env.PORT || 8080;
const wss = new WebSocket.Server({ port: PORT });

const clients = new Map();

function broadcast() {
  const players = Array.from(clients.values()).map((entry) => entry.player);
  const payload = JSON.stringify({ type: 'players_state', players });
  for (const ws of wss.clients) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    try {
      const data = JSON.parse(raw.toString());
      if (data.type === 'player_update' && data.player && data.player.id) {
        const p = data.player;
        if (p.mode === 'race4') {
          const activeRace4 = Array.from(clients.values()).filter(
            (c) => c.player.mode === 'race4' && c.player.id !== p.id
          );
          if (activeRace4.length >= 3) {
            p.mode = 'solo';
          }
        }
        const validDiffs = ['easy', 'normal', 'hard'];
        const curDiff = validDiffs.includes(p.currentDiff) ? p.currentDiff : 'normal';
        const scoreDiff = validDiffs.includes(p.scoreDiff) ? p.scoreDiff : curDiff;

        clients.set(ws, {
          lastSeen: Date.now(),
          player: {
            id: String(p.id).slice(0, 32),
            nick: String(p.nick || 'Гравець').trim().slice(0, 16) || 'Гравець',
            charId: String(p.charId || 'alto'),
            mode: p.mode === 'race4' ? 'race4' : 'solo',
            currentDiff: curDiff,
            scoreDiff: scoreDiff,
            score: Number(p.score) || 0,
            dist: Number(p.dist) || 0,
            x: Number(p.x) || 100,
            y: Number(p.y) || 0,
            angle: Number(p.angle) || 0,
            online: true
          }
        });
        broadcast();
      }
    } catch (_) {}
  });

  ws.on('close', () => {
    clients.delete(ws);
    broadcast();
  });
});

console.log(`WebSocket server listening on port ${PORT}`);
