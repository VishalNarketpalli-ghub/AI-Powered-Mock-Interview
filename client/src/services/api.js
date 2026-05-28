/**
 * api.js — Axios Instance
 *
 * WHAT CHANGED FROM PHASE 3:
 * Added a response interceptor that handles expired/invalid JWT tokens.
 *
 * WHAT IS AN AXIOS INTERCEPTOR?
 * Interceptors are functions that run on EVERY request or response
 * before it reaches your actual code. Think of them as middleware, but for HTTP calls.
 *
 * There are two types:
 *   1. Request interceptors  — run before the request is sent
 *      Use case: attach auth token to every request header
 *
 *   2. Response interceptors — run after the response arrives
 *      Use case: handle global errors (like 401 Unauthorized)
 *
 * OUR INTERCEPTOR:
 * When the server returns 401 (Unauthorized), it means the JWT has expired
 * or was tampered with. The user's session is invalid.
 *
 * Without this interceptor: the API call silently fails, the page shows
 * wrong/empty data, and the user has no idea they need to log in.
 *
 * With this interceptor: 401 anywhere in the app → redirect to /login.
 *
 * WHY window.location INSTEAD OF navigate()?
 * navigate() is a React Router hook — it only works inside React components.
 * api.js is a plain JS file outside React's component tree.
 * window.location.href does a full page reload, which also clears all
 * in-memory state (like the stale user object in AuthContext).
 *
 * WHY SKIP THE REDIRECT ON AUTH ROUTES?
 * When the app first loads, AuthContext calls /api/auth/me to check if
 * the user is logged in. If they're NOT logged in, the server returns 401.
 * This is expected behavior — we don't want to redirect to /login from /login!
 */
import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,  // REQUIRED — sends the httpOnly cookie with every request
})

// ─── Request Interceptor ──────────────────────────────────────────────────────
api.interceptors.request.use((config) => {
  // Read token from localStorage (fallback for mobile/third-party cookie blocking)
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// ─── Response Interceptor ─────────────────────────────────────────────────────
api.interceptors.response.use(
  // Success case — pass through the response unchanged
  (response) => response,

  // Error case — runs whenever the server returns a non-2xx status code
  (error) => {
    if (error.response?.status === 401) {
      // Only redirect if user is NOT already on an auth page
      // (avoids redirect loop when /api/auth/me returns 401 on page load)
      // Also exclude '/' — unauthenticated users on the landing page
      // will naturally get a 401 from /api/auth/me; that is expected.
      const isAuthPage =
        window.location.pathname === '/' ||
        window.location.pathname === '/login' ||
        window.location.pathname === '/register'

      if (!isAuthPage) {
        // Force full page reload to /login — clears all stale state
        window.location.href = '/login'
      }
    }

    // Always re-reject the error so individual catch blocks still work
    return Promise.reject(error)
  }
)

export default api