import axios from 'axios';

export const TOKEN_KEY = 'krikbuzz_token';
export const USER_KEY = 'krikbuzz_user';

const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

let unauthorizedHandler = null;

export function getStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredUser() {
  try {
    const raw = window.localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function persistAuth(token, user) {
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
    window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // Storage may be unavailable in restricted/private browser contexts.
  }
}

export function clearStoredAuth() {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
  } catch {
    // Ignore storage errors on cleanup.
  }
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const serverMessage =
      error.response?.data?.error ||
      error.response?.data?.message ||
      (Array.isArray(error.response?.data?.details)
        ? error.response.data.details.join(', ')
        : null);

    // Attach a readable message while preserving status/response for 422/429 handling.
    error.friendlyMessage = serverMessage || error.message || 'Something went wrong. Please try again.';

    // Clear session on 401 only when an authenticated request fails (not login/signup).
    const requestUrl = error.config?.url || '';
    const isAuthRoute = requestUrl.includes('/api/auth/login') || requestUrl.includes('/api/auth/signup');
    if (status === 401 && !isAuthRoute && error.config?.headers?.Authorization && unauthorizedHandler) {
      unauthorizedHandler();
    }

    return Promise.reject(error);
  }
);

export async function signupRequest({ name, email, password }) {
  const { data } = await api.post('/api/auth/signup', { name, email, password });
  return data;
}

export async function loginRequest({ email, password }) {
  const { data } = await api.post('/api/auth/login', { email, password });
  return data;
}

export async function getMatches() {
  const { data } = await api.get('/api/matches');
  return data;
}

export async function getBallsSince(matchId, since = 0) {
  const { data } = await api.get(`/api/matches/${encodeURIComponent(matchId)}/balls`, {
    params: { since },
  });
  return data;
}

export async function submitPrediction(matchId, { innings, over, bucket }) {
  const { data } = await api.post(`/api/matches/${encodeURIComponent(matchId)}/predictions`, {
    innings,
    over,
    bucket,
  });
  return data;
}

export async function getLeaderboard(matchId) {
  const { data } = await api.get(`/api/matches/${encodeURIComponent(matchId)}/leaderboard`);
  return data;
}

export async function sendChat(matchId, text) {
  const { data } = await api.post(`/api/matches/${encodeURIComponent(matchId)}/chat`, { text });
  return data;
}

export async function askMatch(matchId, question) {
  const { data } = await api.post(`/api/matches/${encodeURIComponent(matchId)}/ask`, { question });
  return data;
}

export async function controlSimulation(matchId, action) {
  const { data } = await api.post(`/api/matches/${encodeURIComponent(matchId)}/simulate`, { action });
  return data;
}
