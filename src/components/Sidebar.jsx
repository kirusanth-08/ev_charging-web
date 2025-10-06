import React from 'react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

/**
 * Sidebar navigation with role-based visibility.
 * Backoffice: Dashboard, Owners, Stations, Bookings
 * Operator: Dashboard, Stations, Bookings
 */
export default function Sidebar() {
  const { user } = useAuth()
  const isBackoffice = user?.role === 'Backoffice'
  const isOperator = user?.role === 'StationOperator'

  const linkClass = ({ isActive }) =>
    `block px-4 py-2 rounded hover:bg-emerald-50 ${isActive ? 'bg-emerald-100 text-emerald-800' : 'text-gray-700'}`

  return (
    <aside className="w-64 hidden md:block border-r bg-white min-h-[calc(100vh-56px)]">
      <div className="p-4">
        <nav className="space-y-1">
          <NavLink to="/" end className={linkClass}>Dashboard</NavLink>
          {isBackoffice && <NavLink to="/owners" className={linkClass}>EV Owners</NavLink>}
          {isBackoffice && <NavLink to="/operators" className={linkClass}>Ev Operators</NavLink>}
          {isBackoffice &&<NavLink to="/stations" className={linkClass}>Stations</NavLink>}
          {isOperator && <NavLink to="/stationOperator" className={linkClass}>Stations</NavLink>}
          {/* {isOperator && <NavLink to="/stationOperator/booking" className={linkClass}>Bookings</NavLink>} */}
          {isBackoffice && <NavLink to="/bookings" className={linkClass}>Bookings</NavLink>}
        </nav>
      </div>
    </aside>
  )
}