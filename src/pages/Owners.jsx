import React, { useEffect, useMemo, useState } from 'react'
import { OwnersAPI } from '../services/api.js'

/**
 * EV Owners management (Backoffice only)
 * - NIC as primary key
 * - CRUD + Activate/Deactivate
 * - Table with search/filter
 */
export default function Owners() {
  const [owners, setOwners] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [query, setQuery] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editItem, setEditItem] = useState(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const { data } = await OwnersAPI.list()
      setOwners(Array.isArray(data) ? data : data?.items ?? [])
    } catch (e) {
      setError(e?.response?.data?.message || e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    if (!query) return owners
    const q = query.toLowerCase()
    return owners.filter(o =>
      (o.nic || '').toLowerCase().includes(q) ||
      (o.fullName || '').toLowerCase().includes(q) ||
      (o.email || '').toLowerCase().includes(q) ||
      (o.vehicleNumber || '').toLowerCase().includes(q)
    )
  }, [owners, query])

  const openCreate = () => { setEditItem(null); setFormOpen(true) }
  const openEdit = (item) => { setEditItem(item); setFormOpen(true) }

  const save = async (payload) => {
    try {
      if (editItem) {
        await OwnersAPI.update(editItem.nic, payload)
      } else {
        await OwnersAPI.create(payload)
      }
      await load()
      setFormOpen(false)
    } catch (e) {
      alert(e?.response?.data?.message || e.message)
    }
  }

  const del = async (nic) => {
    if (!confirm('Delete this EV owner?')) return
    try {
      await OwnersAPI.remove(nic)
      await load()
    } catch (e) {
      alert(e?.response?.data?.message || e.message)
    }
  }

  const toggleActive = async (item) => {
    try {
      if (item.active) {
        await OwnersAPI.deactivate(item.nic)
      } else {
        await OwnersAPI.activate(item.nic)
      }
      await load()
    } catch (e) {
      alert(e?.response?.data?.message || e.message)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h2 className="text-2xl font-semibold">EV Owners</h2>
        <div className="flex gap-2">
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search by NIC, name, email, vehicle"
            className="border rounded px-3 py-2 w-72 max-w-full"
          />
          <button onClick={openCreate} className="px-4 py-2 rounded bg-emerald-600 text-white hover:bg-emerald-700">Add Owner</button>
        </div>
      </div>

      {loading ? <div>Loading…</div> : error ? <div className="p-3 bg-red-50 text-red-700 rounded">{error}</div> : (
        <div className="bg-white rounded shadow overflow-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-gray-100 text-left">
                <th className="px-4 py-2">NIC</th>
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Email</th>
                <th className="px-4 py-2">Phone</th>
                <th className="px-4 py-2">Vehicle</th>
                <th className="px-4 py-2">Active</th>
                <th className="px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(o => (
                <tr key={o.nic} className="border-t">
                  <td className="px-4 py-2 font-mono">{o.nic}</td>
                  <td className="px-4 py-2">{o.fullName}</td>
                  <td className="px-4 py-2">{o.email}</td>
                  <td className="px-4 py-2">{o.phoneNumber}</td>
                  <td className="px-4 py-2">{o.vehicleNumber}</td>
                  <td className="px-4 py-2">
                    <span className={`px-2 py-1 rounded text-xs ${o.active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-700'}`}>
                      {o.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-2 space-x-2">
                    <button onClick={() => openEdit(o)} className="px-3 py-1.5 rounded bg-blue-600 text-white hover:bg-blue-700">Edit</button>
                    <button onClick={() => toggleActive(o)} className="px-3 py-1.5 rounded bg-yellow-500 text-white hover:bg-yellow-600">
                      {o.active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button onClick={() => del(o.nic)} className="px-3 py-1.5 rounded bg-red-600 text-white hover:bg-red-700">Delete</button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td className="px-4 py-4 text-gray-500" colSpan={7}>No owners found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {formOpen && (
        <OwnerFormModal
          initial={editItem}
          onClose={() => setFormOpen(false)}
          onSave={save}
        />
      )}
    </div>
  )
}

function OwnerFormModal({ initial, onClose, onSave }) {
  const [form, setForm] = useState({
    nic: initial?.nic || '',
    fullName: initial?.fullName || '',
    email: initial?.email || '',
    phoneNumber: initial?.phoneNumber || '',
    address: initial?.address || '',
    vehicleNumber: initial?.vehicleNumber || '',
    vehicleModel: initial?.vehicleModel || '',
    active: initial?.active ?? true,
  })
  const isEdit = !!initial

  const onChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  const submit = (e) => {
    e.preventDefault()
    if (!isEdit && !form.nic.trim()) return alert('NIC is required')
    onSave(form)
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/30 p-4">
      <div className="bg-white rounded shadow max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b flex items-center justify-between sticky top-0 bg-white">
          <h3 className="font-semibold">{isEdit ? 'Edit Owner' : 'Add Owner'}</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">✕</button>
        </div>
        <form onSubmit={submit} className="p-4 space-y-3">
          {!isEdit && (
            <div>
              <label className="block text-sm font-medium mb-1">NIC (Primary Key)</label>
              <input name="nic" value={form.nic} onChange={onChange} className="w-full border rounded px-3 py-2" required />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium mb-1">Full Name</label>
            <input name="fullName" value={form.fullName} onChange={onChange} className="w-full border rounded px-3 py-2" required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input type="email" name="email" value={form.email} onChange={onChange} className="w-full border rounded px-3 py-2" required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Phone Number</label>
            <input name="phoneNumber" value={form.phoneNumber} onChange={onChange} className="w-full border rounded px-3 py-2" required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Address</label>
            <textarea name="address" value={form.address} onChange={onChange} className="w-full border rounded px-3 py-2" rows="2" required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Vehicle Number</label>
            <input name="vehicleNumber" value={form.vehicleNumber} onChange={onChange} className="w-full border rounded px-3 py-2" required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Vehicle Model</label>
            <input name="vehicleModel" value={form.vehicleModel} onChange={onChange} className="w-full border rounded px-3 py-2" required />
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