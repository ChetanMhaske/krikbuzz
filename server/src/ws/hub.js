const { WebSocketServer, WebSocket } = require('ws');
const { Ball } = require('../models');
const { toBallMessage } = require('../services/scoring');

const MAX_REPLAY_BUFFER = 5000;
const HEARTBEAT_INTERVAL_MS = 30000;
const NON_NEGATIVE_INT_REGEX = /^\d+$/;

function createWebSocketHub(server, { path = '/ws', ballModel = Ball } = {}) {
  const wss = new WebSocketServer({ server, path });
  // Map<matchId, Set<client>>
  const matchClients = new Map();

  function addClient(client) {
    let set = matchClients.get(client.matchId);
    if (!set) {
      set = new Set();
      matchClients.set(client.matchId, set);
    }
    set.add(client);
  }

  function removeClient(client) {
    const set = matchClients.get(client.matchId);
    if (!set) return;
    set.delete(client);
    if (set.size === 0) {
      matchClients.delete(client.matchId);
    }
  }

  function isClientActive(client) {
    const set = matchClients.get(client.matchId);
    return Boolean(set && set.has(client) && client.ws.readyState === WebSocket.OPEN);
  }

  function safeSend(client, serialized) {
    if (client.ws.readyState !== WebSocket.OPEN) {
      removeClient(client);
      return false;
    }
    try {
      client.ws.send(serialized);
      return true;
    } catch {
      removeClient(client);
      return false;
    }
  }

  function bufferMessage(client, entry) {
    if (client.buffer.length >= MAX_REPLAY_BUFFER) {
      // Fail loudly so the client reconnects instead of silently dropping deliveries.
      removeClient(client);
      try {
        client.ws.close(1013, 'Buffer overflow, please reconnect');
      } catch {
        // Ignore close errors on already-closing sockets.
      }
      return;
    }
    client.buffer.push(entry);
  }

  async function replayAndFlush(client, since) {
    try {
      const missed = await ballModel
        .find({ matchId: client.matchId, seq: { $gt: since } })
        .sort({ seq: 1 })
        .lean();

      if (!isClientActive(client)) return;

      // 1. Send missed balls from DB strictly in ascending seq order.
      for (const ball of missed) {
        if (ball.seq > client.lastSentSeq) {
          const serialized = JSON.stringify(toBallMessage(ball));
          if (!safeSend(client, serialized)) return;
          client.lastSentSeq = ball.seq;
        }
      }

      // 2. Synchronously drain live messages buffered during the DB query.
      //    Skip any ball whose seq was already sent during replay (zero repeats).
      const pending = client.buffer;
      client.buffer = [];

      const bufferedBalls = [];
      const bufferedEvents = [];
      for (const entry of pending) {
        if (entry.msg.type === 'ball') {
          bufferedBalls.push(entry);
        } else {
          bufferedEvents.push(entry);
        }
      }

      bufferedBalls.sort((a, b) => a.msg.seq - b.msg.seq);

      for (const entry of bufferedBalls) {
        if (entry.msg.seq > client.lastSentSeq) {
          if (!safeSend(client, entry.serialized)) return;
          client.lastSentSeq = entry.msg.seq;
        }
      }

      for (const entry of bufferedEvents) {
        if (!safeSend(client, entry.serialized)) return;
      }

      client.ready = true;
    } catch (err) {
      console.error(`[WS] Replay failed for match "${client.matchId}":`, err.message);
      removeClient(client);
      try {
        client.ws.close(1011, 'Replay failed');
      } catch {
        // Ignore close errors.
      }
    }
  }

  wss.on('connection', (ws, req) => {
    let url;
    try {
      url = new URL(req.url || '/', 'http://localhost');
    } catch {
      ws.close(1008, 'Invalid request URL');
      return;
    }

    const matchId = (url.searchParams.get('matchId') || '').trim();
    if (!matchId) {
      ws.close(1008, 'matchId query parameter is required');
      return;
    }

    const rawSince = url.searchParams.get('since');
    let since = null;
    if (rawSince !== null && rawSince.trim() !== '') {
      if (!NON_NEGATIVE_INT_REGEX.test(rawSince.trim())) {
        ws.close(1008, 'since must be a non-negative integer');
        return;
      }
      since = Number.parseInt(rawSince.trim(), 10);
    }

    const client = {
      ws,
      matchId,
      ready: since === null,
      buffer: [],
      lastSentSeq: since === null ? -1 : since,
      isAlive: true,
    };

    // Register synchronously BEFORE any await so no live broadcast slips into the gap.
    addClient(client);

    ws.on('pong', () => {
      client.isAlive = true;
    });

    ws.on('close', () => {
      removeClient(client);
    });

    ws.on('error', () => {
      removeClient(client);
    });

    if (since !== null) {
      replayAndFlush(client, since);
    }
  });

  function broadcastBall(matchId, ballDoc) {
    const clients = matchClients.get(matchId);
    if (!clients || clients.size === 0) return;

    const msg = toBallMessage(ballDoc);
    const serialized = JSON.stringify(msg);
    const entry = { msg, serialized };

    for (const client of Array.from(clients)) {
      if (!client.ready) {
        bufferMessage(client, entry);
      } else if (msg.seq > client.lastSentSeq) {
        if (safeSend(client, serialized)) {
          client.lastSentSeq = msg.seq;
        }
      }
    }
  }

  function broadcastEvent(matchId, payload) {
    const clients = matchClients.get(matchId);
    if (!clients || clients.size === 0) return;

    const serialized = JSON.stringify(payload);
    const entry = { msg: payload, serialized };

    for (const client of Array.from(clients)) {
      if (!client.ready) {
        bufferMessage(client, entry);
      } else {
        safeSend(client, serialized);
      }
    }
  }

  const heartbeat = setInterval(() => {
    for (const clients of matchClients.values()) {
      for (const client of Array.from(clients)) {
        if (!client.isAlive) {
          removeClient(client);
          try {
            client.ws.terminate();
          } catch {
            // Ignore termination errors.
          }
          continue;
        }
        client.isAlive = false;
        try {
          client.ws.ping();
        } catch {
          removeClient(client);
        }
      }
    }
  }, HEARTBEAT_INTERVAL_MS);

  if (typeof heartbeat.unref === 'function') {
    heartbeat.unref();
  }

  function getStats() {
    const perMatch = {};
    let total = 0;
    for (const [matchId, clients] of matchClients.entries()) {
      perMatch[matchId] = clients.size;
      total += clients.size;
    }
    return { total, perMatch };
  }

  function close() {
    clearInterval(heartbeat);
    for (const clients of matchClients.values()) {
      for (const client of Array.from(clients)) {
        try {
          client.ws.close(1001, 'Server shutting down');
        } catch {
          // Ignore close errors.
        }
      }
    }
    matchClients.clear();
    return new Promise((resolve) => wss.close(() => resolve()));
  }

  return {
    wss,
    broadcastBall,
    broadcastEvent,
    getStats,
    close,
  };
}

module.exports = { createWebSocketHub };
