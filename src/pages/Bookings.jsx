import React, { useEffect, useMemo, useState } from 'react'
import { BookingsAPI, OwnersAPI, StationsAPI } from '../services/api.js'

/**
 * Bookings management (Backoffice + Operator)
 * - Create, Update, Cancel reservations
 * - Restrictions:
 *   - Booking within next 7 days only
 *   - Modify/cancel >= 12 hours before reservation start
 * - Show booking list (pending, approved, cancelled)
 */
export default function Bookings() {
  const [bookings, setBookings] = useState([])
  const [stations, setStations] = useState([])
  const [owners, setOwners] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [formOpen, setFormOpen] = useState(false)
  const [editItem, setEditItem] = useState(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const [bRes, sRes, oRes] = await Promise.all([
        BookingsAPI.list(),
        StationsAPI.list(),
        OwnersAPI.list().catch(() => ({ data: [] })) // operator may not fetch owners; keep empty
      ])
      setBookings(Array.isArray(bRes.data) ? bRes.data : bRes.data?.items ?? [])
      setStations(Array.isArray(sRes.data) ? sRes.data : sRes.data?.items ?? [])
      setOwners(Array.isArray(oRes.data) ? oRes.data : oRes.data?.items ?? [])
    } catch (e) {
      setError(e?.response?.data?.message || e.message)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return bookings
    return bookings.filter(b => (b.status || 'pending').toLowerCase() === statusFilter)
  }, [bookings, statusFilter])

  const openCreate = () => { setEditItem(null); setFormOpen(true) }
  const openEdit = (item) => { setEditItem(item); setFormOpen(true) }

  const isModifiable = (item) => {
    const start = new Date(item.startTime)
    const diffHours = (start - new Date()) / (1000 * 60 * 60)
    return diffHours >= 12
  }

  const save = async (payload) => {
    try {
      // Enforce within 7 days
      const start = new Date(payload.startTime)
      const now = new Date()
      const diffDays = (start - now) / (1000 * 60 * 60 * 24)
      if (diffDays < 0 || diffDays > 7) {
        return alert('Bookings must be within the next 7 days.')
      }
      if (editItem) {
        if (!isModifiable(editItem)) return alert('Must modify at least 12 hours before start time.')
        await BookingsAPI.update(editItem.id, payload)
      } else {
        await BookingsAPI.create(payload)
      }
      await load()
      setFormOpen(false)
    } catch (e) {
      alert(e?.response?.data?.message || e.message)
    }
  }

  const cancel = async (item) => {
    if (!isModifiable(item)) return alert('Must cancel at least 12 hours before start time.')
    if (!confirm('Cancel this booking?')) return
    try {
      await BookingsAPI.cancel(item.id)
      await load()
    } catch (e) {
      alert(e?.response?.data?.message || e.message)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h2 className="text-2xl font-semibold">Bookings</h2>
        <div className="flex gap-2 items-center">
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="border rounded px-3 py-2">
            <option value="all">All</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <button onClick={openCreate} className="px-4 py-2 rounded bg-emerald-600 text-white hover:bg-emerald-700">New Booking</button>
        </div>
      </div>

      {loading ? <div>Loading…</div> : error ? <div className="p-3 bg-red-50 text-red-700 rounded">{error}</div> : (
        <div className="bg-white rounded shadow overflow-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-gray-100 text-left">
                <th className="px-4 py-2">Owner (NIC)</th>
                <th className="px-4 py-2">Station</th>
                <th className="px-4 py-2">Start</th>
                <th className="px-4 py-2">End</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(b => (
                <tr key={b.id} className="border-t">
                  <td className="px-4 py-2">{b.ownerNic || b.owner?.nic}</td>
                  <td className="px-4 py-2">{b.stationName || b.station?.name}</td>
                  <td className="px-4 py-2">{formatDateTime(b.startTime)}</td>
                  <td className="px-4 py-2">{formatDateTime(b.endTime)}</td>
                  <td className="px-4 py-2">
                    <span className={`px-2 py-1 rounded text-xs ${
                      b.status === 'cancelled' ? 'bg-gray-100 text-gray-700' :
                      b.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : 'bg-yellow-50 text-yellow-700'
                    }`}>{(b.status || 'pending').toUpperCase()}</span>
                  </td>
                  <td className="px-4 py-2 space-x-2">
                    <button onClick={() => openEdit(b)} className="px-3 py-1.5 rounded bg-blue-600 text-white hover:bg-blue-700" disabled={!isModifiable(b)}>
                      Edit
                    </button>
                    <button onClick={() => cancel(b)} className="px-3 py-1.5 rounded bg-red-600 text-white hover:bg-red-700" disabled={!isModifiable(b) || b.status === 'cancelled'}>
                      Cancel
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td className="px-4 py-4 text-gray-500" colSpan={6}>No bookings found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {formOpen && (
        <BookingFormModal
          initial={editItem}
          stations={stations.filter(s => s.active !== false)}
          owners={owners}
          onClose={() => setFormOpen(false)}
          onSave={save}
        />
      )}
    </div>
  )
}

function formatDateTime(v) {
  if (!v) return ''
  const d = new Date(v)
  return d.toLocaleString()
}

function BookingFormModal({ initial, stations, owners, onClose, onSave }) {
  // If owners list empty (operator), allow manual NIC entry
  const [form, setForm] = useState({
    ownerNic: initial?.ownerNic || initial?.owner?.nic || '',
    stationId: initial?.stationId || initial?.station?.id || (stations[0]?.id ?? ''),
    startTime: initial?.startTime ? toLocalInput(initial.startTime) : '',
    endTime: initial?.endTime ? toLocalInput(initial.endTime) : '',
    notes: initial?.notes || ''
  })
  const isEdit = !!initial

  const onChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    const payload = {
      ownerNic: form.ownerNic,
      stationId: form.stationId,
      startTime: new Date(form.startTime).toISOString(),
      endTime: new Date(form.endTime).toISOString(),
      notes: form.notes
    }
    // Basic validation
    if (!payload.ownerNic || !payload.stationId || !form.startTime || !form.endTime) {
      return alert('All fields are required.')
    }
    if (new Date(form.endTime) <= new Date(form.startTime)) {
      return alert('End time must be after start time.')
    }
    // Restriction within next 7 days enforced in parent (save)
    onSave(payload)
  }

  // Helper to compute min/max for date-time input (now to 7 days ahead)
  const nowLocal = toLocalInput(new Date())
  const maxLocal = toLocalInput(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000))

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/30 p-4">
      <div className="bg-white rounded shadow max-w-md w-full">
        <div className="p-4 border-b flex items-center justify-between">
          <h3 className="font-semibold">{isEdit ? 'Edit Booking' : 'New Booking'}</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">✕</button>
        </div>
        <form onSubmit={submit} className="p-4 space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1">Owner NIC</label>
            {owners.length > 0 ? (
              <select
                name="ownerNic"
                value={form.ownerNic}
                onChange={onChange}
                className="w-full border rounded px-3 py-2"
                required
              >
                <option value="">Select owner</option>
                {owners.map(o => <option key={o.nic} value={o.nic}>{o.nic} - {o.name}</option>)}
              </select>
            ) : (
              <input
                name="ownerNic"
                value={form.ownerNic}
                onChange={onChange}
                placeholder="Enter NIC"
                className="w-full border rounded px-3 py-2"
                required
              />
            )}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Station</label>
            <select
              name="stationId"
              value={form.stationId}
              onChange={onChange}
              className="w-full border rounded px-3 py-2"
              required
            >
              <option value="">Select station</option>
              {stations.map(s => <option key={s.id} value={s.id}>{s.name} ({s.location})</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Start Time</label>
            <input
              type="datetime-local"
              name="startTime"
              value={form.startTime}
              min={nowLocal}
              max={maxLocal}
              onChange={onChange}
              className="w-full border rounded px-3 py-2"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">End Time</label>
            <input
              type="datetime-local"
              name="endTime"
              value={form.endTime}
              min={form.startTime || nowLocal}
              max={maxLocal}
              onChange={onChange}
              className="w-full border rounded px-3 py-2"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Notes</label>
            <textarea
              name="notes"
              value={form.notes}
              onChange={onChange}
              className="w-full border rounded px-3 py-2"
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded bg-gray-100 hover:bg-gray-200">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded bg-emerald-600 text-white hover:bg-emerald-700">Save</button>
          </div>
        </form>
      </div>
    </div>
  )
}

function toLocalInput(date) {
  const d = new Date(date)
  // Convert to YYYY-MM-DDTHH:mm for input type=datetime-local
  const pad = (n) => `${n}`.padStart(2, '0')
  const yyyy = d.getFullYear()
  const mm = pad(d.getMonth() + 1)
  const dd = pad(d.getDate())
  const hh = pad(d.getHours())
  const min = pad(d.getMinutes())
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`
}