import React, { useEffect, useMemo, useState } from "react";
import { BookingsAPI, StationsAPI } from "../services/api.js";

/**
 * Bookings management (Backoffice)
 * - Create, Update, Delete reservations
 * - Restrictions:
 *   - Booking within next 7 days only
 *   - Modify/delete >= 12 hours before reservation start
 * - Show booking list (pending, approved, cancelled)
 */
export default function Bookings() {
  const [bookings, setBookings] = useState([]);
  const [stations, setStations] = useState([]);
  const [evOwners, setEvOwners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [bRes, sRes, oRes] = await Promise.all([
        BookingsAPI.list(),
        BookingsAPI.getStationDropdown().catch(() => ({ data: { data: [] } })),
        BookingsAPI.getEvOwnersDropdown().catch(() => ({ data: { data: [] } })),
      ]);

      // Fix: Access the correct data path from the API response
      setBookings(bRes.data?.data || []);
      setStations(sRes.data?.data || []);
      setEvOwners(oRes.data?.data || []);
    } catch (e) {
      setError(e?.response?.data?.message || e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    if (statusFilter === "all") return bookings;
    return bookings.filter(
      (b) =>
        (b.status || "pending").toLowerCase() === statusFilter.toLowerCase()
    );
  }, [bookings, statusFilter]);

  const openCreate = () => {
    setEditItem(null);
    setFormOpen(true);
  };
  const openEdit = (item) => {
    setEditItem(item);
    setFormOpen(true);
  };

  const isModifiable = (item) => {
    const start = new Date(item.reservationDateTime);
    const diffHours = (start - new Date()) / (1000 * 60 * 60);
    return diffHours >= 12;
  };

  const save = async (payload) => {
    try {
      // Enforce within 7 days
      const start = new Date(payload.reservationDateTime);
      const now = new Date();
      const diffDays = (start - now) / (1000 * 60 * 60 * 24);
      if (diffDays < 0 || diffDays > 7) {
        return alert("Bookings must be within the next 7 days.");
      }
      if (editItem) {
        if (!isModifiable(editItem))
          return alert("Must modify at least 12 hours before start time.");
        await BookingsAPI.update(editItem.bookingId, payload);
      } else {
        await BookingsAPI.create(payload);
      }
      await load();
      setFormOpen(false);
    } catch (e) {
      alert(e?.response?.data?.message || e.message);
    }
  };

  const deleteBooking = async (item) => {
    if (!isModifiable(item))
      return alert("Must delete at least 12 hours before start time.");
    if (!confirm("Delete this booking?")) return;

    const reason = prompt("Enter reason for deletion (optional):");

    try {
      await BookingsAPI.delete(item.bookingId, reason);
      await load();
    } catch (e) {
      alert(e?.response?.data?.message || e.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h2 className="text-2xl font-semibold">Bookings</h2>
        <div className="flex gap-2 items-center">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border rounded px-3 py-2"
          >
            <option value="all">All</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <button
            onClick={openCreate}
            className="px-4 py-2 rounded bg-emerald-600 text-white hover:bg-emerald-700"
          >
            New Booking
          </button>
        </div>
      </div>

      {loading ? (
        <div>Loading…</div>
      ) : error ? (
        <div className="p-3 bg-red-50 text-red-700 rounded">{error}</div>
      ) : (
        <div className="bg-white rounded shadow overflow-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-gray-100 text-left">
                <th className="px-4 py-2">Owner</th>
                <th className="px-4 py-2">Station</th>
                <th className="px-4 py-2">Slot</th>
                <th className="px-4 py-2">Start Time</th>
                <th className="px-4 py-2">Duration (hrs)</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((b) => (
                <tr key={b.bookingId} className="border-t">
                  <td className="px-4 py-2">{b.evOwnerNic}</td>
                  <td className="px-4 py-2">{b.stationName}</td>
                  <td className="px-4 py-2">{b.slotNumber}</td>
                  <td className="px-4 py-2">
                    {formatDateTime(b.reservationDateTime)}
                  </td>
                  <td className="px-4 py-2">{b.duration}</td>
                  <td className="px-4 py-2">
                    <span
                      className={`px-2 py-1 rounded text-xs ${
                        b.status === "Cancelled"
                          ? "bg-gray-100 text-gray-700"
                          : b.status === "Approved"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-yellow-50 text-yellow-700"
                      }`}
                    >
                      {(b.status || "Pending").toUpperCase()}
                    </span>
                  </td>
                  <td className="px-4 py-2 space-x-2">
                    <button
                      onClick={() => openEdit(b)}
                      className="px-3 py-1.5 rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                      disabled={!isModifiable(b)}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => deleteBooking(b)}
                      className="px-3 py-1.5 rounded bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                      disabled={!isModifiable(b) || b.status === "Cancelled"}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td className="px-4 py-4 text-gray-500" colSpan={7}>
                    No bookings found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {formOpen && (
        <BookingFormModal
          initial={editItem}
          stations={stations.filter((s) => s.active !== false)}
          evOwners={evOwners}
          onClose={() => setFormOpen(false)}
          onSave={save}
        />
      )}
    </div>
  );
}

function formatDateTime(v) {
  if (!v) return "";
  const d = new Date(v);
  return d.toLocaleString();
}

function BookingFormModal({ initial, stations, evOwners, onClose, onSave }) {
  const [form, setForm] = useState({
    evOwnerNic: initial?.evOwnerNic || "",
    stationId: initial?.stationId || (stations[0]?.stationId ?? ""),
    slotNumber: initial?.slotNumber || 1,
    reservationDateTime: initial?.reservationDateTime
      ? toLocalInput(initial.reservationDateTime)
      : "",
    duration: initial?.duration || 1,
    notes: initial?.notes || "",
  });
  const isEdit = !!initial;

  const onChange = (e) => {
    const { name, value, type } = e.target;
    setForm((f) => ({
      ...f,
      [name]: type === "number" ? Number(value) : value,
    }));
  };

  const submit = (e) => {
    e.preventDefault();

    // Basic validation
    if (!form.evOwnerNic && !isEdit) {
      return alert("EV Owner is required.");
    }
    if (!form.stationId && !isEdit) {
      return alert("Station is required.");
    }
    if (!form.reservationDateTime) {
      return alert("Reservation date/time is required.");
    }
    if (form.duration < 1) {
      return alert("Duration must be at least 1 hour.");
    }

    const payload = {
      evOwnerNic: form.evOwnerNic,
      stationId: form.stationId,
      slotNumber: form.slotNumber,
      reservationDateTime: new Date(form.reservationDateTime).toISOString(),
      duration: form.duration,
      notes: form.notes,
    };

    // For edit, only send the fields that can be updated
    if (isEdit) {
      delete payload.evOwnerNic;
      delete payload.stationId;
      delete payload.slotNumber;
    }

    onSave(payload);
  };

  // Helper to compute min/max for date-time input (now to 7 days ahead)
  const nowLocal = toLocalInput(new Date());
  const maxLocal = toLocalInput(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/30 p-4">
      <div className="bg-white rounded shadow max-w-md w-full">
        <div className="p-4 border-b flex items-center justify-between">
          <h3 className="font-semibold">
            {isEdit ? "Edit Booking" : "New Booking"}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
        </div>
        <form onSubmit={submit} className="p-4 space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1">EV Owner</label>
            <select
              name="evOwnerNic"
              value={form.evOwnerNic}
              onChange={onChange}
              className="w-full border rounded px-3 py-2"
              required
              disabled={isEdit}
            >
              <option value="">Select EV Owner</option>
              {evOwners.map((o) => (
                <option key={o.nic} value={o.nic}>
                  {o.fullName} ({o.nic})
                </option>
              ))}
            </select>
            {isEdit && (
              <p className="text-xs text-gray-500 mt-1">
                Cannot change owner when editing
              </p>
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
              disabled={isEdit}
            >
              <option value="">Select station</option>
              {stations.map((s) => (
                <option key={s.stationId} value={s.stationId}>
                  {s.name} ({s.location})
                </option>
              ))}
            </select>
            {isEdit && (
              <p className="text-xs text-gray-500 mt-1">
                Cannot change station when editing
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">
              Slot Number
            </label>
            <input
              type="number"
              name="slotNumber"
              value={form.slotNumber}
              onChange={onChange}
              min="1"
              className="w-full border rounded px-3 py-2"
              required
              disabled={isEdit}
            />
            {isEdit && (
              <p className="text-xs text-gray-500 mt-1">
                Cannot change slot when editing
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">
              Reservation Date & Time
            </label>
            <input
              type="datetime-local"
              name="reservationDateTime"
              value={form.reservationDateTime}
              min={nowLocal}
              max={maxLocal}
              onChange={onChange}
              className="w-full border rounded px-3 py-2"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">
              Duration (hours)
            </label>
            <input
              type="number"
              name="duration"
              value={form.duration}
              onChange={onChange}
              min="1"
              max="24"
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
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded bg-gray-100 hover:bg-gray-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded bg-emerald-600 text-white hover:bg-emerald-700"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function toLocalInput(date) {
  const d = new Date(date);
  // Convert to YYYY-MM-DDTHH:mm for input type=datetime-local
  const pad = (n) => `${n}`.padStart(2, "0");
  const yyyy = d.getFullYear();
  const mm = pad(d.getMonth() + 1);
  const dd = pad(d.getDate());
  const hh = pad(d.getHours());
  const min = pad(d.getMinutes());
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}
