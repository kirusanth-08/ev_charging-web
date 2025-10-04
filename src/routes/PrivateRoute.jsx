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
  const { isAuthenticated, user, loading } = useAuth()

  // Show loading state while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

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