/**
 * ProtectedRoute.jsx
 *
 * WHAT CHANGED FROM PHASE 3:
 * Changed from a "children wrapper" pattern to React Router v6's Outlet pattern.
 *
 * ─── OLD PATTERN (what we had): ──────────────────────────────────────────────
 * ProtectedRoute received `children` as a prop and rendered them.
 * Used like: <ProtectedRoute><Dashboard /></ProtectedRoute>
 *
 * In App.jsx, a `wrap()` helper was used:
 *   const wrap = (Component) => <ProtectedRoute><Component /></ProtectedRoute>
 *   <Route path="/dashboard" element={wrap(Dashboard)} />
 *
 * PROBLEM: wrap() creates a new function on every render. React sees the
 * element as a different component each time and unmounts/remounts it.
 *
 * ─── NEW PATTERN (Layout Routes): ────────────────────────────────────────────
 * React Router v6 introduced "Layout Routes" — a parent Route with no path,
 * whose only purpose is to wrap child Routes with a shared component.
 *
 * The <Outlet /> component is provided by React Router and renders
 * whichever child route matched. It's like {children} but for routes.
 *
 * This is the OFFICIAL React Router v6 pattern for route protection.
 *
 * Usage in App.jsx:
 *   <Route element={<ProtectedRoute />}>          ← layout route
 *     <Route path="/dashboard" element={...} />  ← child routes
 *     <Route path="/interviews" element={...} />
 *   </Route>
 *
 * WHY THIS IS BETTER:
 * - React Router handles the element creation — no wrap() function needed
 * - Components are stable — React doesn't unmount/remount on re-renders
 * - Much cleaner App.jsx — the intent is obvious from the route tree
 * - Official React Router recommendation
 */
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const ProtectedRoute = () => {
  const { user, loading } = useAuth()

  // Show a loading spinner while we're checking if the user is logged in.
  // Without this, there's a "flash" where the app renders the login redirect
  // for a brief moment even for authenticated users.
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-950">
        <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  // <Outlet /> renders the matched child route — this is how Layout Routes work.
  // If no user → redirect to login.
  // If user exists → render whatever child route matched.
  return user ? <Outlet /> : <Navigate to="/login" replace />
}

export default ProtectedRoute
