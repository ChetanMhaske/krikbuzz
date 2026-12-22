import { useCallback, useEffect, useRef, useState } from 'react';

const MAX_BACKOFF_MS = 15000;
const BASE_BACKOFF_MS = 1000;

function resolveWsBaseUrl() {
  const explicitWs = (import.meta.env.VITE_WS_URL || '').trim().replace(/\/+$/, '');
  if (explicitWs) return explicitWs;

  const explicitApi = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (explicitApi) {
    return explicitApi.replace(/^http/i, (match) => (match.toLowerCase() === 'https' ? 'wss' : 'ws'));
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}`;
}

function insertBallSorted(prev, nextBall) {
  if (prev.length === 0 || nextBall.seq > prev[prev.length - 1].seq) {
    return [...prev, nextBall];
  }
  const copy = [...prev, nextBall];
  copy.sort((a, b) => a.seq - b.seq);
  return copy;
}

export function useMatchSocket(matchId, { enabled = true } = {}) {
  const [balls, setBalls] = useState([]);
  const [lastSeq, setLastSeq] = useState(0);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);

  const wsRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const attemptRef = useRef(0);
  const lastSeqRef = useRef(0);
  const seenSeqsRef = useRef(new Set());
  const seenChatIdsRef = useRef(new Set());
  const pendingCommentaryRef = useRef(new Map());

  const resetState = useCallback(() => {
    lastSeqRef.current = 0;
    seenSeqsRef.current = new Set();
    seenChatIdsRef.current = new Set();
    pendingCommentaryRef.current = new Map();
    setBalls([]);
    setLastSeq(0);
    setChatMessages([]);
    setLeaderboard([]);
    setError(null);
  }, []);

  useEffect(() => {
    resetState();

    if (!enabled || !matchId) {
      setStatus('idle');
      return undefined;
    }

    let disposed = false;

    const clearReconnect = () => {
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
    };

    const connect = (isReconnect = false) => {
      if (disposed) return;

      clearReconnect();
      setStatus(isReconnect ? 'reconnecting' : 'connecting');

      const wsBase = resolveWsBaseUrl();
      // Always pass the highest seq seen so the server replays every missed ball before live ones.
      const url = `${wsBase}/ws?matchId=${encodeURIComponent(matchId)}&since=${lastSeqRef.current}`;

      let socket;
      try {
        socket = new WebSocket(url);
      } catch (err) {
        setStatus('error');
        setError(err.message || 'Unable to open WebSocket connection');
        return;
      }

      wsRef.current = socket;

      socket.onopen = () => {
        if (disposed) return;
        attemptRef.current = 0;
        setStatus('connected');
        setError(null);
      };

      socket.onmessage = (event) => {
        if (disposed) return;

        let msg;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }

        if (!msg || typeof msg !== 'object') return;

        if (msg.type === 'ball') {
          if (typeof msg.seq !== 'number' || seenSeqsRef.current.has(msg.seq)) {
            return;
          }

          seenSeqsRef.current.add(msg.seq);
          if (msg.seq > lastSeqRef.current) {
            lastSeqRef.current = msg.seq;
            setLastSeq(msg.seq);
          }

          const lateCommentary = pendingCommentaryRef.current.get(msg.seq);
          if (lateCommentary !== undefined) {
            pendingCommentaryRef.current.delete(msg.seq);
          }

          const ball = lateCommentary !== undefined
            ? { ...msg, commentary: lateCommentary }
            : msg;

          setBalls((prev) => insertBallSorted(prev, ball));
          return;
        }

        if (msg.type === 'commentary' && typeof msg.seq === 'number') {
          const text = msg.text ?? msg.commentary ?? '';
          setBalls((prev) => {
            const idx = prev.findIndex((b) => b.seq === msg.seq);
            if (idx === -1) {
              pendingCommentaryRef.current.set(msg.seq, text);
              return prev;
            }
            const next = [...prev];
            next[idx] = { ...next[idx], commentary: text };
            return next;
          });
          return;
        }

        if (msg.type === 'chat') {
          const chatKey = msg.id || msg._id;
          if (chatKey && seenChatIdsRef.current.has(chatKey)) return;
          if (chatKey) seenChatIdsRef.current.add(chatKey);
          setChatMessages((prev) => [...prev, msg]);
          return;
        }

        if (msg.type === 'leaderboard') {
          setLeaderboard(Array.isArray(msg.entries) ? msg.entries : msg.leaderboard || []);
        }
      };

      socket.onerror = () => {
        if (disposed) return;
        setError('Live connection interrupted. Reconnecting...');
      };

      socket.onclose = (event) => {
        if (disposed) return;

        // Do not retry forever on invalid query parameters (policy violation).
        if (event.code === 1008) {
          setStatus('error');
          setError(event.reason || 'Connection rejected by server');
          return;
        }

        attemptRef.current += 1;
        const delay = Math.min(
          MAX_BACKOFF_MS,
          BASE_BACKOFF_MS * Math.pow(2, attemptRef.current - 1)
        );
        setStatus('reconnecting');
        reconnectTimerRef.current = window.setTimeout(() => connect(true), delay);
      };
    };

    connect(false);

    return () => {
      disposed = true;
      clearReconnect();
      if (wsRef.current) {
        try {
          wsRef.current.close(1000, 'Component unmounted');
        } catch {
          // Ignore close errors during unmount.
        }
        wsRef.current = null;
      }
    };
  }, [matchId, enabled, resetState]);

  const reconnect = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.close(4000, 'Manual reconnect');
    }
  }, []);

  return {
    balls,
    lastSeq,
    status,
    error,
    chatMessages,
    leaderboard,
    reconnect,
  };
}
