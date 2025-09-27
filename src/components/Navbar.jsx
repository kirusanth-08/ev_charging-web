import React from 'react'
import { useAuth } from '../context/AuthContext.jsx'

/**
 * Navbar with role-aware display and logout button.
 */
export default function Navbar() {
  const { user, logout } = useAuth()
  return (
    <nav className="bg-white shadow sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-emerald-600" />
          <div>
            <h1 className="text-lg font-semibold">EV Charging Station Booking</h1>
            <p className="text-xs text-gray-500">Role: {user?.role}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-600">{user?.name || user?.email}</span>
          <button
            onClick={logout}
            className="px-3 py-1.5 rounded bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm"
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  )
}