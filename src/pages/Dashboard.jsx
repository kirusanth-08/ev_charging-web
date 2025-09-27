import React, { useEffect, useState } from 'react'
import { BookingsAPI, OwnersAPI, StationsAPI } from '../services/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { Link } from 'react-router-dom'

/**
 * Dashboard:
 * - Shows counts: Total EV Owners, Active Stations, Upcoming Reservations
 * - Quick actions buttons
 * Fetches lists and derives counts client-side.
 */
export default function Dashboard() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [counts, setCounts] = useState({
    owners: 0,
    activeStations: 0,
    upcoming: 0,
  })
  const [err, setErr] = useState(null)

  useEffect(() => {
    let ignore = false
    async function load() {
      setLoading(true)
      setErr(null)
      try {
        const [ownersRes, stationsRes, bookingsRes] = await Promise.all([
          // Backoffice may access owners; operator might be restricted on backend. If 403, ignore.
          OwnersAPI.list().catch(() => ({ data: [] })),
          StationsAPI.list(),
          BookingsAPI.list({ status: 'pending' }).catch(() => ({ data: [] })),
        ])
        if (ignore) return
        const owners = Array.isArray(ownersRes.data) ? ownersRes.data : ownersRes.data?.items ?? []
        const stations = Array.isArray(stationsRes.data) ? stationsRes.data : stationsRes.data?.items ?? []
        const bookings = Array.isArray(bookingsRes.data) ? bookingsRes.data : bookingsRes.data?.items ?? []

        const activeStations = stations.filter(s => s.active !== false).length
        const now = new Date()
        const upcoming = bookings.filter(b => new Date(b.startTime) > now).length

        setCounts({
          owners: owners.length,
          activeStations,
          upcoming,
        })
      } catch (e) {
        setErr(e?.response?.data?.message || e.message)
      } finally {
        if (!ignore) setLoading(false)
      }
    }
    load()
    return () => { ignore = true }
  }, [])

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold">Dashboard</h2>
      {err && <div className="p-3 bg-red-50 text-red-700 rounded">{err}</div>}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard title="Total EV Owners" value={counts.owners} />
        <StatCard title="Active Charging Stations" value={counts.activeStations} />
        <StatCard title="Upcoming Reservations" value={counts.upcoming} />
      </div>

      <div>
        <h3 className="text-lg font-semibold mb-3">Quick actions</h3>
        <div className="flex flex-wrap gap-3">
          {user?.role === 'Backoffice' && (
            <Link to="/owners" className="px-4 py-2 rounded bg-emerald-600 text-white hover:bg-emerald-700">
              Manage EV Owners
            </Link>
          )}
          <Link to="/stations" className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700">
            Manage Stations
          </Link>
          <Link to="/bookings" className="px-4 py-2 rounded bg-indigo-600 text-white hover:bg-indigo-700">
            Manage Bookings
          </Link>
        </div>
      </div>
    </div>
  )
}

function StatCard({ title, value }) {
  return (
    <div className="bg-white rounded shadow p-4">
      <div className="text-sm text-gray-500">{title}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  )
}