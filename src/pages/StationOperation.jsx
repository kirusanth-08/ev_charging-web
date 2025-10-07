import React, { useEffect, useMemo, useState } from "react";
import { MapPin, Search, X, Loader, Edit2, Power } from "lucide-react";
import { StationOperatorAPI } from "../services/api";

export default function StationOperation() {
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");
  const [editItem, setEditItem] = useState(null);
  const [formOpen, setFormOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await StationOperatorAPI.list();
      const stationsData = response.data?.data || [];
      setStations(Array.isArray(stationsData) ? stationsData : []);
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
    if (!query) return stations;
    const q = query.toLowerCase();
    return stations.filter(
      (s) =>
        (s.name || "").toLowerCase().includes(q) ||
        (s.location?.address || "").toLowerCase().includes(q) ||
        (s.location?.city || "").toLowerCase().includes(q) ||
        (s.type || "").toLowerCase().includes(q)
    );
  }, [stations, query]);

  const openEdit = (item) => {
    setEditItem(item);
    setFormOpen(true);
  };

  const save = async (payload) => {
    try {
      const formattedPayload = {
        name: payload.name,
        location: {
          address: payload.location.address,
          city: payload.location.city,
          latitude: payload.location.latitude,
          longitude: payload.location.longitude,
        },
        type: payload.type,
        slots: payload.slots.map((slot) => ({
          slotNumber: slot.slotNumber,
          isAvailable: slot.isAvailable,
          powerRating: slot.powerRating,
          connectorType: slot.connectorType,
        })),
      };

      await StationOperatorAPI.update(editItem.stationId, formattedPayload);
      await load();
      setFormOpen(false);
      setEditItem(null);
    } catch (e) {
      alert(e?.response?.data?.message || e.message);
    }
  };

  return (
    <div className="space-y-6 p-6 bg-gradient-to-br from-emerald-50 to-green-50 min-h-screen">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold text-emerald-800">
            My Charging Stations
          </h2>
          <p className="text-sm text-emerald-600 mt-1">
            Manage your charging station network
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-emerald-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search stations..."
              className="border border-emerald-200 rounded-lg pl-9 pr-3 py-2 w-64 max-w-full 
                       focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500
                       bg-white/70 backdrop-blur-sm placeholder-emerald-300"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-md hover:shadow-lg transition-all p-4 border border-emerald-100">
          <div className="text-sm text-emerald-600">Total Stations</div>
          <div className="text-2xl font-semibold mt-1 text-emerald-800">
            {stations.length}
          </div>
        </div>
        <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-md hover:shadow-lg transition-all p-4 border border-emerald-100">
          <div className="text-sm text-emerald-600">Active Stations</div>
          <div className="text-2xl font-semibold mt-1 text-emerald-600">
            {stations.filter((s) => s.isActive).length}
          </div>
        </div>
        <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-md hover:shadow-lg transition-all p-4 border border-emerald-100">
          <div className="text-sm text-emerald-600">Total Slots</div>
          <div className="text-2xl font-semibold mt-1">
            {stations.reduce((sum, s) => sum + s.totalSlots, 0)}
          </div>
        </div>
        <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-md hover:shadow-lg transition-all p-4 border border-emerald-100">
          <div className="text-sm text-emerald-600">Available Slots</div>
          <div className="text-2xl font-semibold mt-1 text-blue-600">
            {stations.reduce((sum, s) => sum + s.availableSlots, 0)}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-emerald-500 border-t-transparent"></div>
        </div>
      ) : error ? (
        <div className="p-4 bg-red-50/80 backdrop-blur-sm text-red-700 rounded-lg border border-red-200">
          {error}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filtered.map((station) => (
            <div
              key={station.stationId}
              className="bg-white/80 backdrop-blur-sm rounded-xl shadow-md hover:shadow-lg 
                          transition-all border border-emerald-100"
            >
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-lg font-semibold text-emerald-800">
                        {station.name}
                      </h3>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          station.type === "DC"
                            ? "bg-purple-100 text-purple-700 border border-purple-200"
                            : "bg-blue-100 text-blue-700 border border-blue-200"
                        }`}
                      >
                        {station.type}
                      </span>
                    </div>
                    <div className="flex items-start gap-2 text-sm text-emerald-600">
                      <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <div>
                        <div className="font-medium">
                          {station.location.city}
                        </div>
                        <div className="text-xs text-emerald-500">
                          {station.location.address}
                        </div>
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      station.isActive
                        ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                        : "bg-gray-100 text-gray-700 border border-gray-200"
                    }`}
                  >
                    {station.isActive ? "● Active" : "○ Inactive"}
                  </span>
                </div>

                <div className="border-t pt-3 mb-3">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <div className="text-gray-500">Total Slots</div>
                      <div className="font-semibold">{station.totalSlots}</div>
                    </div>
                    <div>
                      <div className="text-gray-500">Available</div>
                      <div className="font-semibold text-emerald-600">
                        {station.availableSlots}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="text-xs font-medium text-gray-700 mb-1">
                    Charging Slots:
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {station.slots.map((slot) => (
                      <div
                        key={slot.slotNumber}
                        className={`p-2 rounded border text-xs ${
                          slot.isAvailable
                            ? "bg-emerald-50 border-emerald-200"
                            : "bg-gray-50 border-gray-200"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium">
                            Slot {slot.slotNumber}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-xs ${
                              slot.isAvailable
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {slot.isAvailable ? "Free" : "Busy"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-600">
                          <Power className="w-3 h-3" />
                          <span>{slot.powerRating} kW</span>
                          <span>•</span>
                          <span>{slot.connectorType}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => openEdit(station)}
                  className="w-full px-4 py-2 rounded-lg bg-gradient-to-r from-emerald-600 to-green-500 
                           text-white hover:from-emerald-700 hover:to-green-600 
                           transition-all duration-200 shadow-sm hover:shadow-md 
                           flex items-center justify-center gap-2"
                >
                  <Edit2 className="w-4 h-4" />
                  Edit Station Details
                </button>
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="col-span-2 text-center py-12 bg-white/80 backdrop-blur-sm rounded-xl shadow-md border border-emerald-100">
              <div className="text-emerald-600">
                {query
                  ? "No stations match your search."
                  : "No stations found."}
              </div>
            </div>
          )}
        </div>
      )}

      {formOpen && editItem && (
        <StationEditModal
          station={editItem}
          onClose={() => {
            setFormOpen(false);
            setEditItem(null);
          }}
          onSave={save}
        />
      )}
    </div>
  );
}

function StationEditModal({ station, onClose, onSave }) {
  const [form, setForm] = useState({
    name: station.name,
    location: {
      address: station.location.address,
      city: station.location.city,
      latitude: station.location.latitude,
      longitude: station.location.longitude,
    },
    type: station.type,
    slots: station.slots.map((s) => ({ ...s })),
  });

  const onChange = (e) => {
    const { name, value } = e.target;
    if (name.startsWith("location.")) {
      const field = name.split(".")[1];
      setForm((f) => ({
        ...f,
        location: {
          ...f.location,
          [field]:
            field === "latitude" || field === "longitude"
              ? parseFloat(value) || 0
              : value,
        },
      }));
    } else {
      setForm((f) => ({ ...f, [name]: value }));
    }
  };

  const updateSlot = (index, field, value) => {
    setForm((f) => ({
      ...f,
      slots: f.slots.map((slot, i) =>
        i === index
          ? {
              ...slot,
              [field]: field === "powerRating" ? parseFloat(value) : value,
            }
          : slot
      ),
    }));
  };

  const handleSubmit = () => {
    onSave(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full my-8">
        <div className="p-4 border-b flex items-center justify-between sticky top-0 bg-white z-10 rounded-t-lg">
          <h3 className="font-semibold text-lg">
            Edit Station: {station.name}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="space-y-4">
            <h4 className="font-medium text-gray-900">Basic Information</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Station Name
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={onChange}
                  className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Charger Type
                </label>
                <select
                  name="type"
                  value={form.type}
                  onChange={onChange}
                  className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="AC">AC (Alternating Current)</option>
                  <option value="DC">DC (Direct Current - Fast)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-medium text-gray-900">Location Details</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">City</label>
                <input
                  name="location.city"
                  value={form.location.city}
                  onChange={onChange}
                  className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-1">
                  Address
                </label>
                <input
                  name="location.address"
                  value={form.location.address}
                  onChange={onChange}
                  className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Latitude
                </label>
                <input
                  name="location.latitude"
                  type="number"
                  step="any"
                  value={form.location.latitude}
                  onChange={onChange}
                  className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Longitude
                </label>
                <input
                  name="location.longitude"
                  type="number"
                  step="any"
                  value={form.location.longitude}
                  onChange={onChange}
                  className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-medium text-gray-900">Charging Slots</h4>
            <div className="space-y-3">
              {form.slots.map((slot, index) => (
                <div key={index} className="p-4 border rounded bg-gray-50">
                  <div className="mb-3">
                    <span className="font-medium text-sm">
                      Slot {slot.slotNumber}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">
                        Power Rating (kW)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={slot.powerRating}
                        onChange={(e) =>
                          updateSlot(index, "powerRating", e.target.value)
                        }
                        className="w-full border rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">
                        Connector Type
                      </label>
                      <select
                        value={slot.connectorType}
                        onChange={(e) =>
                          updateSlot(index, "connectorType", e.target.value)
                        }
                        className="w-full border rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="Type2">Type 2</option>
                        <option value="CCS">CCS</option>
                        <option value="CHAdeMO">CHAdeMO</option>
                        <option value="Type1">Type 1</option>
                      </select>
                    </div>
                    <div className="flex items-end">
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={slot.isAvailable}
                          onChange={(e) =>
                            updateSlot(index, "isAvailable", e.target.checked)
                          }
                          className="w-4 h-4"
                        />
                        Available
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              onClick={onClose}
              className="px-6 py-2 rounded bg-gray-100 hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              className="px-6 py-2 rounded bg-blue-600 text-white hover:bg-blue-700 transition-colors"
            >
              Update Station
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
