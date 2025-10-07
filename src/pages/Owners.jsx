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
  const [actionLoading, setActionLoading] = useState(null) // Track which action is loading

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await OwnersAPI.list()
      // Handle different response structures
      const data = response.data?.data || response.data || []
      // Map backend's isActive to frontend's active
      const mappedData = (Array.isArray(data) ? data : []).map(owner => ({
        ...owner,
        active: owner.isActive ?? owner.active // Support both field names
      }))
      setOwners(mappedData)
    } catch (e) {
      setError(e?.response?.data?.message || e.message)
      console.error('Load owners error:', e)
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

  const openCreate = () => { 
    setEditItem(null)
    setFormOpen(true)
  }

  const openEdit = (item) => { 
    setEditItem(item)
    setFormOpen(true)
  }

  const save = async (formData) => {
    try {
      // Transform form data to match backend schema
      const payload = {
        nic: formData.nic,
        fullName: formData.fullName,
        email: formData.email,
        phoneNumber: formData.phoneNumber,
        address: formData.address,
        vehicleNumber: formData.vehicleNumber,
        vehicleModel: formData.vehicleModel,
        isActive: formData.active // Map 'active' to 'isActive'
      }

      if (editItem) {
        // Update existing owner - don't send NIC in payload for PUT
        const { nic, ...updatePayload } = payload
        await OwnersAPI.update(editItem.nic, updatePayload)
        alert('Owner updated successfully!')
      } else {
        // Create new owner
        await OwnersAPI.create(payload)
        alert('Owner created successfully!')
      }
      await load()
      setFormOpen(false)
    } catch (e) {
      const errorMsg = e?.response?.data?.message || e.message || 'Operation failed'
      alert('Error: ' + errorMsg)
      console.error('Save error:', e?.response?.data || e)
    }
  }

  const del = async (nic, ownerName) => {
    if (!confirm(`Are you sure you want to delete "${ownerName}"?\n\nThis action cannot be undone.`)) {
      return
    }
    
    setActionLoading(`delete-${nic}`)
    try {
      await OwnersAPI.remove(nic)
      alert('Owner deleted successfully!')
      await load()
    } catch (e) {
      const errorMsg = e?.response?.data?.message || e.message || 'Delete failed'
      alert('Error: ' + errorMsg)
      console.error('Delete error:', e)
    } finally {
      setActionLoading(null)
    }
  }

  const toggleActive = async (item) => {
    const action = item.active ? 'deactivate' : 'activate'
    const confirmMsg = item.active 
      ? `Deactivate "${item.fullName}"?\n\nThis owner will not be able to make bookings.`
      : `Activate "${item.fullName}"?\n\nThis owner will be able to make bookings again.`
    
    if (!confirm(confirmMsg)) {
      return
    }

    setActionLoading(`${action}-${item.nic}`)
    try {
      if (item.active) {
        await OwnersAPI.deactivate(item.nic)
        alert('Owner deactivated successfully!')
      } else {
        await OwnersAPI.activate(item.nic)
        alert('Owner activated successfully!')
      }
      await load()
    } catch (e) {
      const errorMsg = e?.response?.data?.message || e.message || 'Operation failed'
      alert('Error: ' + errorMsg)
      console.error('Toggle active error:', e)
    } finally {
      setActionLoading(null)
    }
  }

  return (
    <div className="space-y-4 p-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h2 className="text-2xl font-semibold text-gray-800">EV Owners</h2>
        <div className="flex gap-2">
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search by NIC, name, email, vehicle"
            className="border border-gray-300 rounded px-3 py-2 w-72 max-w-full focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button 
            onClick={openCreate} 
            className="px-4 py-2 rounded bg-emerald-600 text-white hover:bg-emerald-700 transition-colors whitespace-nowrap"
          >
            + Add Owner
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-gray-600">Loading owners...</p>
          </div>
        </div>
      ) : error ? (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded">
          <strong>Error:</strong> {error}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gray-100 text-left border-b border-gray-200">
                  <th className="px-4 py-3 font-semibold text-gray-700">NIC</th>
                  <th className="px-4 py-3 font-semibold text-gray-700">Name</th>
                  <th className="px-4 py-3 font-semibold text-gray-700">Email</th>
                  <th className="px-4 py-3 font-semibold text-gray-700">Phone</th>
                  <th className="px-4 py-3 font-semibold text-gray-700">Vehicle</th>
                  <th className="px-4 py-3 font-semibold text-gray-700">Status</th>
                  <th className="px-4 py-3 font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(o => (
                  <tr key={o.nic} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-gray-900">{o.nic}</td>
                    <td className="px-4 py-3 text-gray-900">{o.fullName}</td>
                    <td className="px-4 py-3 text-gray-600">{o.email}</td>
                    <td className="px-4 py-3 text-gray-600">{o.phoneNumber}</td>
                    <td className="px-4 py-3 text-gray-600">{o.vehicleNumber}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        o.active 
                          ? 'bg-emerald-100 text-emerald-700' 
                          : 'bg-gray-100 text-gray-700'
                      }`}>
                        {o.active ? '● Active' : '○ Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button 
                          onClick={() => openEdit(o)} 
                          className="px-3 py-1.5 rounded bg-blue-600 text-white hover:bg-blue-700 transition-colors text-xs font-medium"
                        >
                          Edit
                        </button>
                        <button 
                          onClick={() => toggleActive(o)}
                          disabled={actionLoading === `${o.active ? 'deactivate' : 'activate'}-${o.nic}`}
                          className={`px-3 py-1.5 rounded transition-colors text-xs font-medium ${
                            o.active
                              ? 'bg-yellow-500 text-white hover:bg-yellow-600'
                              : 'bg-green-500 text-white hover:bg-green-600'
                          } disabled:opacity-50 disabled:cursor-not-allowed`}
                        >
                          {actionLoading === `${o.active ? 'deactivate' : 'activate'}-${o.nic}` ? (
                            <span className="flex items-center gap-1">
                              <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                              </svg>
                            </span>
                          ) : (
                            o.active ? 'Deactivate' : 'Activate'
                          )}
                        </button>
                        {/* <button 
                          onClick={() => del(o.nic, o.fullName)}
                          disabled={actionLoading === `delete-${o.nic}`}
                          className="px-3 py-1.5 rounded bg-red-600 text-white hover:bg-red-700 transition-colors text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {actionLoading === `delete-${o.nic}` ? (
                            <span className="flex items-center gap-1">
                              <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                              </svg>
                            </span>
                          ) : (
                            'Delete'
                          )}
                        </button> */}
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td className="px-4 py-8 text-center text-gray-500" colSpan={7}>
                      {query ? 'No owners match your search.' : 'No owners found. Click "Add Owner" to create one.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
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
    active: initial?.active ?? initial?.isActive ?? true, // Support both field names
  })
  const [saving, setSaving] = useState(false)
  const isEdit = !!initial

  const onChange = (e) => {
    const { name, type, checked, value } = e.target
    setForm(f => ({ ...f, [name]: type === 'checkbox' ? checked : value }))
  }

  const submit = async (e) => {
    e.preventDefault()
    
    // Validation
    if (!isEdit && !form.nic.trim()) {
      alert('NIC is required')
      return
    }
    if (!form.fullName.trim()) {
      alert('Full Name is required')
      return
    }
    if (!form.email.trim()) {
      alert('Email is required')
      return
    }
    if (!form.phoneNumber.trim()) {
      alert('Phone Number is required')
      return
    }

    setSaving(true)
    try {
      await onSave(form)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b flex items-center justify-between sticky top-0 bg-white">
          <h3 className="text-lg font-semibold text-gray-800">
            {isEdit ? 'Edit Owner' : 'Add New Owner'}
          </h3>
          <button 
            onClick={onClose} 
            className="text-gray-400 hover:text-gray-600 transition-colors"
            disabled={saving}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <form onSubmit={submit} className="p-4 space-y-4">
          {!isEdit && (
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">
                NIC <span className="text-red-500">*</span>
              </label>
              <input 
                name="nic" 
                value={form.nic} 
                onChange={onChange} 
                className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500" 
                placeholder="e.g., 200122401971"
                required 
              />
              <p className="text-xs text-gray-500 mt-1">This will be the unique identifier</p>
            </div>
          )}
          
          {isEdit && (
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">NIC</label>
              <input 
                value={form.nic} 
                className="w-full border border-gray-300 rounded px-3 py-2 bg-gray-50 cursor-not-allowed" 
                disabled 
              />
              <p className="text-xs text-gray-500 mt-1">NIC cannot be changed</p>
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">
              Full Name <span className="text-red-500">*</span>
            </label>
            <input 
              name="fullName" 
              value={form.fullName} 
              onChange={onChange} 
              className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500" 
              placeholder="e.g., John Doe"
              required 
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">
              Email <span className="text-red-500">*</span>
            </label>
            <input 
              type="email" 
              name="email" 
              value={form.email} 
              onChange={onChange} 
              className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500" 
              placeholder="e.g., john@example.com"
              required 
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">
              Phone Number <span className="text-red-500">*</span>
            </label>
            <input 
              name="phoneNumber" 
              value={form.phoneNumber} 
              onChange={onChange} 
              className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500" 
              placeholder="e.g., 0771234567"
              required 
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">
              Address <span className="text-red-500">*</span>
            </label>
            <textarea 
              name="address" 
              value={form.address} 
              onChange={onChange} 
              className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500" 
              rows="2" 
              placeholder="e.g., 123 Main Street, Colombo"
              required 
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">
              Vehicle Number <span className="text-red-500">*</span>
            </label>
            <input 
              name="vehicleNumber" 
              value={form.vehicleNumber} 
              onChange={onChange} 
              className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500" 
              placeholder="e.g., CAR-1234"
              required 
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">
              Vehicle Model <span className="text-red-500">*</span>
            </label>
            <input 
              name="vehicleModel" 
              value={form.vehicleModel} 
              onChange={onChange} 
              className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500" 
              placeholder="e.g., Tesla Model 3"
              required 
            />
          </div>
          
          <div className="flex items-center gap-2 p-3 bg-gray-50 rounded">
            <input 
              id="active" 
              type="checkbox" 
              name="active" 
              checked={form.active} 
              onChange={onChange}
              className="w-4 h-4 text-emerald-600 rounded focus:ring-2 focus:ring-emerald-500"
            />
            <label htmlFor="active" className="text-sm font-medium text-gray-700 cursor-pointer">
              Active (Owner can make bookings)
            </label>
          </div>
          
          <div className="flex justify-end gap-2 pt-2">
            <button 
              type="button" 
              onClick={onClose} 
              className="px-4 py-2 rounded border border-gray-300 hover:bg-gray-50 transition-colors"
              disabled={saving}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="px-4 py-2 rounded bg-emerald-600 text-white hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={saving}
            >
              {saving ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Saving...
                </span>
              ) : (
                isEdit ? 'Update Owner' : 'Create Owner'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
} 
