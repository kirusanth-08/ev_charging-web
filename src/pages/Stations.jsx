import React, { useEffect, useMemo, useState } from 'react'
import { StationsAPI } from '../services/api.js'

/**
 * Stations management (Backoffice + Operator)
 * - Create new stations: Name, Location, Type (AC/DC), Available Slots
 * - Update details and slot schedules
 * - Deactivate station (prevented by backend if active bookings exist)
 */
export default function Stations() {
  const [stations, setStations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [query, setQuery] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [editItem, setEditItem] = useState(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const { data } = await StationsAPI.list()
      setStations(Array.isArray(data) ? data : data?.items ?? [])
    } catch (e) {
      setError(e?.response?.data?.message || e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    if (!query) return stations
    const q = query.toLowerCase()
    return stations.filter(s =>
      (s.name || '').toLowerCase().includes(q) ||
      (s.location || '').toLowerCase().includes(q) ||
      (s.type || '').toLowerCase().includes(q)
    )
  }, [stations, query])

  const openCreate = () => { setEditItem(null); setFormOpen(true) }
  const openEdit = (item) => { setEditItem(item); setFormOpen(true) }
  const openSchedule = (item) => { setEditItem(item); setScheduleOpen(true) }

  const save = async (payload) => {
    try {
      if (editItem) {
        await StationsAPI.update(editItem.id, payload)
      } else {
        await StationsAPI.create(payload)
      }
      await load()
      setFormOpen(false)
    } catch (e) {
      alert(e?.response?.data?.message || e.message)
    }
  }

  const saveSchedule = async (stationId, schedule) => {
    try {
      await StationsAPI.updateSchedule(stationId, { schedule })
      await load()
      setScheduleOpen(false)
    } catch (e) {
      alert(e?.response?.data?.message || e.message)
    }
  }

  const deactivate = async (id) => {
    if (!confirm('Deactivate this station?')) return
    try {
      await StationsAPI.deactivate(id)
      await load()
    } catch (e) {
      alert(e?.response?.data?.message || e.message || 'Cannot deactivate station with active bookings.')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h2 className="text-2xl font-semibold">Charging Stations</h2>
        <div className="flex gap-2">
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search by name, location, type"
            className="border rounded px-3 py-2 w-72 max-w-full"
          />
          <button onClick={openCreate} className="px-4 py-2 rounded bg-emerald-600 text-white hover:bg-emerald-700">Add Station</button>
        </div>
      </div>

      {loading ? <div>Loading…</div> : error ? <div className="p-3 bg-red-50 text-red-700 rounded">{error}</div> : (
        <div className="bg-white rounded shadow overflow-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-gray-100 text-left">
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Location</th>
                <th className="px-4 py-2">Type</th>
                <th className="px-4 py-2">Available Slots</th>
                <th className="px-4 py-2">Active</th>
                <th className="px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(s => (
                <tr key={s.id} className="border-t">
                  <td className="px-4 py-2">{s.name}</td>
                  <td className="px-4 py-2">{s.location}</td>
                  <td className="px-4 py-2">{s.type}</td>
                  <td className="px-4 py-2">{s.availableSlots}</td>
                  <td className="px-4 py-2">
                    <span className={`px-2 py-1 rounded text-xs ${s.active !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-700'}`}>
                      {s.active !== false ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-2 space-x-2">
                    <button onClick={() => openEdit(s)} className="px-3 py-1.5 rounded bg-blue-600 text-white hover:bg-blue-700">Edit</button>
                    <button onClick={() => openSchedule(s)} className="px-3 py-1.5 rounded bg-indigo-600 text-white hover:bg-indigo-700">Schedule</button>
                    <button onClick={() => deactivate(s.id)} className="px-3 py-1.5 rounded bg-yellow-500 text-white hover:bg-yellow-600">Deactivate</button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td className="px-4 py-4 text-gray-500" colSpan={6}>No stations found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {formOpen && (
        <StationFormModal
          initial={editItem}
          onClose={() => setFormOpen(false)}
          onSave={save}
        />
      )}
      {scheduleOpen && editItem && (
        <ScheduleModal
          station={editItem}
          onClose={() => setScheduleOpen(false)}
          onSave={(schedule) => saveSchedule(editItem.id, schedule)}
        />
      )}
    </div>
  )
}

function StationFormModal({ initial, onClose, onSave }) {
  const [form, setForm] = useState({
    name: initial?.name || '',
    location: initial?.location || '',
    type: initial?.type || 'AC',
    availableSlots: initial?.availableSlots ?? 1,
    active: initial?.active ?? true,
  })
  const isEdit = !!initial
  const onChange = (e) => {
    const { name, type, value, checked } = e.target
    setForm(f => ({ ...f, [name]: type === 'checkbox' ? checked : (name === 'availableSlots' ? Number(value) : value) }))
  }
  const submit = (e) => { e.preventDefault(); onSave(form) }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/30 p-4">
      <div className="bg-white rounded shadow max-w-md w-full">
        <div className="p-4 border-b flex items-center justify-between">
          <h3 className="font-semibold">{isEdit ? 'Edit Station' : 'Add Station'}</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">✕</button>
        </div>
        <form onSubmit={submit} className="p-4 space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1">Name</label>
            <input name="name" value={form.name} onChange={onChange} className="w-full border rounded px-3 py-2" required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Location</label>
            <input name="location" value={form.location} onChange={onChange} className="w-full border rounded px-3 py-2" required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Type</label>
            <select name="type" value={form.type} onChange={onChange} className="w-full border rounded px-3 py-2">
              <option value="AC">AC</option>
              <option value="DC">DC</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Available Slots</label>
            <input type="number" min="1" name="availableSlots" value={form.availableSlots} onChange={onChange} className="w-full border rounded px-3 py-2" required />
          </div>
          <div className="flex items-center gap-2">
            <input id="active" type="checkbox" name="active" checked={form.active} onChange={onChange} />
            <label htmlFor="active">Active</label>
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

function ScheduleModal({ station, onClose, onSave }) {
  // Simplified schedule: list of { dayOfWeek, start, end }
  const [rows, setRows] = useState(station.schedule || [])

  const addRow = () => setRows(r => [...r, { dayOfWeek: 'Mon', start: '08:00', end: '18:00' }])
  const removeRow = (idx) => setRows(r => r.filter((_, i) => i !== idx))
  const update = (idx, key, val) => setRows(r => r.map((row, i) => i === idx ? { ...row, [key]: val } : row))
  const submit = (e) => { e.preventDefault(); onSave(rows) }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/30 p-4">
      <div className="bg-white rounded shadow max-w-xl w-full">
        <div className="p-4 border-b flex items-center justify-between">
          <h3 className="font-semibold">Edit Schedule - {station.name}</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">✕</button>
        </div>
        <form onSubmit={submit} className="p-4 space-y-3">
          <div className="overflow-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gray-100 text-left">
                  <th className="px-3 py-2">Day</th>
                  <th className="px-3 py-2">Start</th>
                  <th className="px-3 py-2">End</th>
                  <th className="px-3 py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, idx) => (
                  <tr key={idx} className="border-t">
                    <td className="px-3 py-2">
                      <select value={r.dayOfWeek} onChange={e => update(idx, 'dayOfWeek', e.target.value)} className="border rounded px-2 py-1">
                        {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <input type="time" value={r.start} onChange={e => update(idx, 'start', e.target.value)} className="border rounded px-2 py-1" />
                    </td>
                    <td className="px-3 py-2">
                      <input type="time" value={r.end} onChange={e => update(idx, 'end', e.target.value)} className="border rounded px-2 py-1" />
                    </td>
                    <td className="px-3 py-2">
                      <button type="button" onClick={() => removeRow(idx)} className="px-3 py-1.5 rounded bg-red-600 text-white hover:bg-red-700">Remove</button>
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && <tr><td className="px-3 py-3 text-gray-500" colSpan={4}>No schedule rows. Add one.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex justify-between">
            <button type="button" onClick={addRow} className="px-4 py-2 rounded bg-gray-100 hover:bg-gray-200">Add Row</button>
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded bg-gray-100 hover:bg-gray-200">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded bg-emerald-600 text-white hover:bg-emerald-700">Save</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}