import React from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

/**
 * PrivateRoute: Protects routes and optionally enforces role-based access.
 * - If not authenticated: redirects to /login.
 * - If allowedRoles provided and user role is not included: redirects to home (/).
 * Can be used as a wrapper or as a route element.
 */
export default function PrivateRoute({ allowedRoles, children }) {
  const { isAuthenticated, user } = useAuth()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />
  }

  // When used as wrapper with children, render children
  if (children) return children

  // When used in Routes nesting, render nested routes
  return <Outlet />
}