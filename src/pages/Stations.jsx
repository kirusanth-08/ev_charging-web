import React, { useEffect, useMemo, useState, useRef } from "react";
import { MapPin, Navigation, Search, Plus, X, Loader } from "lucide-react";
import { StationsAPI } from "../services/api";

export default function Stations() {
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [mapView, setMapView] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await StationsAPI.list();
      console.log("Full API Response:", response);
      console.log("Response data:", response.data);

      const stationsData = response.data?.data || response.data || [];
      console.log("Extracted stations:", stationsData);

      setStations(Array.isArray(stationsData) ? stationsData : []);
    } catch (e) {
      console.error("API Error:", e);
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
  const openSchedule = (item) => {
    setEditItem(item);
    setScheduleOpen(true);
  };

  const save = async (payload) => {
    try {
      // Format payload to match backend structure
      const formattedPayload = {
        stationId: editItem?.stationId || editItem?.id || "",
        name: payload.name,
        location: {
          address: payload.location.address,
          city: payload.location.city,
          latitude: payload.location.latitude,
          longitude: payload.location.longitude,
        },
        type: payload.type,
        operatorId: payload.operatorId, // Add operatorId
        slots: payload.slots.map((slot) => ({
          slotNumber: slot.slotNumber,
          isAvailable: slot.isAvailable,
          powerRating: slot.powerRating,
          connectorType: slot.connectorType,
        })),
      };

      if (editItem && (editItem.stationId || editItem.id)) {
        await StationsAPI.update(
          editItem.stationId || editItem.id,
          formattedPayload
        );
      } else {
        await StationsAPI.create(formattedPayload);
      }
      await load();
      setFormOpen(false);
    } catch (e) {
      alert(e?.response?.data?.message || e.message);
    }
  };

  const saveSchedule = async (stationId, schedule) => {
    try {
      await StationsAPI.updateSchedule(stationId, { schedule });
      await load();
      setScheduleOpen(false);
    } catch (e) {
      alert(e?.response?.data?.message || e.message);
    }
  };

  const deactivate = async (id) => {
    if (!confirm("Are you sure you want to deactivate this station?")) return;
    try {
      const response = await StationsAPI.deactivate(id);
      console.log("Deactivation response:", response);

      // Show success message
      alert(response?.data?.message || "Station deactivated successfully");

      // Reload the stations list to show updated status
      await load();
    } catch (e) {
      console.error("Deactivation error:", e);
      alert(
        e?.response?.data?.message ||
          e.message ||
          "Cannot deactivate station with active bookings."
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h2 className="text-2xl font-semibold">Charging Stations</h2>
        <div className="flex gap-2 flex-wrap">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, location, type"
            className="border rounded px-3 py-2 w-72 max-w-full"
          />
          <button
            onClick={() => setMapView(!mapView)}
            className={`px-4 py-2 rounded flex items-center gap-2 ${
              mapView
                ? "bg-blue-600 text-white"
                : "bg-gray-100 hover:bg-gray-200"
            }`}
          >
            <MapPin className="w-4 h-4" />
            {mapView ? "List View" : "Map View"}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
        </div>
      ) : error ? (
        <div className="p-3 bg-red-50 text-red-700 rounded">{error}</div>
      ) : mapView ? (
        <StationMap stations={filtered} onEditStation={openEdit} />
      ) : (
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
              {filtered.map((s) => (
                <tr
                  key={s.id || s.stationId}
                  className="border-t hover:bg-gray-50"
                >
                  <td className="px-4 py-2 font-medium">{s.name}</td>
                  <td className="px-4 py-2">
                    <div className="text-xs text-gray-600">
                      {s.location?.city}
                    </div>
                    <div className="text-xs text-gray-500">
                      {s.location?.address}
                    </div>
                  </td>
                  <td className="px-4 py-2">
                    <span
                      className={`px-2 py-1 rounded text-xs ${
                        s.type === "DC"
                          ? "bg-purple-100 text-purple-700"
                          : "bg-blue-100 text-blue-700"
                      }`}
                    >
                      {s.type}
                    </span>
                  </td>
                  <td className="px-4 py-2">
                    {s.availableSlots || s.slots?.length || 0}
                  </td>
                  <td className="px-4 py-2">
                    <span
                      className={`px-2 py-1 rounded text-xs ${
                        s.isActive === true
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {s.isActive === true ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-2 space-x-2">
                    <button
                      onClick={() => openEdit(s)}
                      className="px-3 py-1.5 rounded bg-blue-600 text-white text-xs hover:bg-blue-700"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => openSchedule(s)}
                      className="px-3 py-1.5 rounded bg-indigo-600 text-white text-xs hover:bg-indigo-700"
                    >
                      Schedule
                    </button>
                    {s.isActive === true && (
                      <button
                        onClick={() => deactivate(s.id || s.stationId)}
                        className="px-3 py-1.5 rounded bg-yellow-500 text-white text-xs hover:bg-yellow-600"
                      >
                        Deactivate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td
                    className="px-4 py-8 text-gray-500 text-center"
                    colSpan={6}
                  >
                    No stations found.
                  </td>
                </tr>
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
          onSave={(schedule) =>
            saveSchedule(editItem.id || editItem.stationId, schedule)
          }
        />
      )}
    </div>
  );
}

// Google Maps API Key
const GOOGLE_MAPS_API_KEY = "AIzaSyBaeXQQc-68GUbpWROAEsTNj2D8ec7q_Jg";


// Interactive Map Component with Google Maps and Click-to-Add functionality
function StationMap({ stations, onEditStation }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const [selectedStation, setSelectedStation] = useState(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [clickedLocation, setClickedLocation] = useState(null);
  const [loadingLocation, setLoadingLocation] = useState(false);

  // Load Google Maps Script
  useEffect(() => {
    if (window.google && window.google.maps) {
      setMapLoaded(true);
      return;
    }

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places`;
    script.async = true;
    script.defer = true;
    script.onload = () => setMapLoaded(true);
    script.onerror = () =>
      alert("Failed to load Google Maps. Please check your API key.");
    document.head.appendChild(script);

    return () => {
      // Cleanup if needed
    };
  }, []);

  // Initialize Map
  useEffect(() => {
    if (!mapLoaded || !mapRef.current || mapInstanceRef.current) return;

    const sriLankaCenter = { lat: 7.8731, lng: 80.7718 };

    mapInstanceRef.current = new window.google.maps.Map(mapRef.current, {
      center: sriLankaCenter,
      zoom: 8,
      mapTypeControl: true,
      streetViewControl: false,
      fullscreenControl: true,
    });

    // Add click listener to map for adding new stations
    mapInstanceRef.current.addListener("click", async (event) => {
      const lat = event.latLng.lat();
      const lng = event.latLng.lng();

      setLoadingLocation(true);
      setClickedLocation({ lat, lng });

      try {
        // Reverse geocode to get address
        const geocoder = new window.google.maps.Geocoder();
        geocoder.geocode({ location: { lat, lng } }, (results, status) => {
          if (status === "OK" && results[0]) {
            const address = results[0].formatted_address;
            const addressComponents = results[0].address_components;

            // Extract city from address components
            let city = "";
            for (let component of addressComponents) {
              if (component.types.includes("locality")) {
                city = component.long_name;
                break;
              } else if (
                component.types.includes("administrative_area_level_2")
              ) {
                city = component.long_name;
              }
            }

            setClickedLocation({
              lat,
              lng,
              address,
              city: city || "Unknown",
              formatted_address: address,
            });
            setLoadingLocation(false);
          } else {
            setClickedLocation({
              lat,
              lng,
              address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
              city: "Unknown",
            });
            setLoadingLocation(false);
          }
        });
      } catch (error) {
        console.error("Geocoding error:", error);
        setClickedLocation({
          lat,
          lng,
          address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
          city: "Unknown",
        });
        setLoadingLocation(false);
      }
    });
  }, [mapLoaded]);

  // Add Markers for existing stations
  useEffect(() => {
    if (!mapInstanceRef.current || !window.google) return;

    // Clear existing markers
    markersRef.current.forEach((marker) => marker.setMap(null));
    markersRef.current = [];

    // Add new markers
    stations.forEach((station, index) => {
      if (!station.location?.latitude || !station.location?.longitude) return;

      const marker = new window.google.maps.Marker({
        position: {
          lat: station.location.latitude,
          lng: station.location.longitude,
        },
        map: mapInstanceRef.current,
        title: station.name,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 12,
          fillColor: station.type === "DC" ? "#7c3aed" : "#2563eb",
          fillOpacity: 1,
          strokeColor: "#ffffff",
          strokeWeight: 3,
        },
        label: {
          text: (index + 1).toString(),
          color: "#ffffff",
          fontSize: "12px",
          fontWeight: "bold",
        },
      });

      marker.addListener("click", () => {
        setSelectedStation(index);
        setClickedLocation(null);
        mapInstanceRef.current.panTo(marker.getPosition());
      });

      markersRef.current.push(marker);
    });

    // Fit bounds to show all markers
    if (stations.length > 0) {
      const bounds = new window.google.maps.LatLngBounds();
      stations.forEach((station) => {
        if (station.location?.latitude && station.location?.longitude) {
          bounds.extend({
            lat: station.location.latitude,
            lng: station.location.longitude,
          });
        }
      });
      mapInstanceRef.current.fitBounds(bounds);
    }
  }, [stations, mapLoaded]);

  const selected = selectedStation !== null ? stations[selectedStation] : null;

  const handleAddStationFromMap = () => {
    if (clickedLocation) {
      // Create a temporary station object with the clicked location
      const tempStation = {
        name: "", // Will be filled in the form
        location: {
          latitude: clickedLocation.lat,
          longitude: clickedLocation.lng,
          address: clickedLocation.address || "",
          city: clickedLocation.city || "",
        },
        type: "AC",
        slots: [
          {
            slotNumber: 1,
            isAvailable: true,
            powerRating: 22,
            connectorType: "Type2",
          },
        ],
        active: true,
      };
      onEditStation(tempStation);
      setClickedLocation(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold text-lg">Station Locations Map</h3>
            <p className="text-xs text-gray-500 mt-1">
              Click anywhere on the map to add a new station
            </p>
          </div>
          <div className="flex gap-2 text-sm">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full bg-blue-600"></div>
              <span className="text-gray-600">AC Stations</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full bg-purple-600"></div>
              <span className="text-gray-600">DC Stations</span>
            </div>
          </div>
        </div>
        {!mapLoaded ? (
          <div
            className="flex items-center justify-center bg-gray-100 rounded"
            style={{ height: "600px" }}
          >
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
              <p className="text-gray-600">Loading Google Maps...</p>
            </div>
          </div>
        ) : (
          <div
            ref={mapRef}
            style={{ height: "600px", borderRadius: "8px" }}
          ></div>
        )}
      </div>

      {/* Clicked Location Info */}
      {clickedLocation && (
        <div className="bg-white rounded-lg shadow p-4 border-2 border-emerald-500">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-start gap-3">
              <MapPin className="w-6 h-6 text-emerald-600 mt-1" />
              <div>
                <h4 className="font-semibold text-lg">New Station Location</h4>
                {loadingLocation ? (
                  <div className="flex items-center gap-2 text-sm text-gray-600 mt-1">
                    <Loader className="w-4 h-4 animate-spin" />
                    <span>Fetching location details...</span>
                  </div>
                ) : (
                  <p className="text-sm text-gray-600">
                    {clickedLocation.address}
                  </p>
                )}
              </div>
            </div>
            <button
              onClick={() => setClickedLocation(null)}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm mb-4">
            <div>
              <div className="text-gray-500">City</div>
              <div className="font-medium">{clickedLocation.city}</div>
            </div>
            <div>
              <div className="text-gray-500">Coordinates</div>
              <div className="font-medium text-xs">
                {clickedLocation.lat.toFixed(6)},{" "}
                {clickedLocation.lng.toFixed(6)}
              </div>
            </div>
          </div>
          <button
            onClick={handleAddStationFromMap}
            disabled={loadingLocation}
            className="w-full px-4 py-2 rounded bg-emerald-600 text-white hover:bg-emerald-700 disabled:bg-gray-400 flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Charging Station Here
          </button>
        </div>
      )}

      {/* Existing Station Info */}
      {selected && !clickedLocation && (
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-start justify-between mb-3">
            <div>
              <h4 className="font-semibold text-lg">{selected.name}</h4>
              <p className="text-sm text-gray-600">
                {selected.location?.address}, {selected.location?.city}
              </p>
            </div>
            <button
              onClick={() => setSelectedStation(null)}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <div className="text-gray-500">Type</div>
              <div className="font-medium">{selected.type}</div>
            </div>
            <div>
              <div className="text-gray-500">Total Slots</div>
              <div className="font-medium">
                {selected.slots?.length || selected.availableSlots || 0}
              </div>
            </div>
            <div>
              <div className="text-gray-500">Location</div>
              <div className="font-medium text-xs">
                {selected.location?.latitude?.toFixed(4)},{" "}
                {selected.location?.longitude?.toFixed(4)}
              </div>
            </div>
            <div>
              <button
                onClick={() => onEditStation(selected)}
                className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700 w-full"
              >
                Edit Station
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StationFormModal({ initial, onClose, onSave }) {
  const [form, setForm] = useState({
    name: initial?.name || "",
    location: {
      address: initial?.location?.address || "",
      city: initial?.location?.city || "",
      latitude: initial?.location?.latitude || 7.8731,
      longitude: initial?.location?.longitude || 80.7718,
    },
    type: initial?.type || "AC",
    operatorId: initial?.operatorId || "",
    slots: initial?.slots || [
      {
        slotNumber: 1,
        isAvailable: true,
        powerRating: 22,
        connectorType: "Type2",
      },
    ],
    active: initial?.active ?? true,
  });

  const [operators, setOperators] = useState([]);
  const [loadingOperators, setLoadingOperators] = useState(false);

  const isEdit = !!(initial?.id || initial?.stationId);

  // Fetch operators on mount
  useEffect(() => {
    const fetchOperators = async () => {
      setLoadingOperators(true);
      try {
        const { data } = await StationsAPI.lists();
        setOperators(data?.data || data || []);
      } catch (error) {
        console.error("Failed to load operators:", error);
        alert("Failed to load operators. Please refresh the page.");
      } finally {
        setLoadingOperators(false);
      }
    };
    fetchOperators();
  }, []);

  const onChange = (e) => {
    const { name, type, value, checked } = e.target;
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
      setForm((f) => ({ ...f, [name]: type === "checkbox" ? checked : value }));
    }
  };

  const addSlot = () => {
    const newSlotNumber =
      Math.max(...form.slots.map((s) => s.slotNumber), 0) + 1;
    setForm((f) => ({
      ...f,
      slots: [
        ...f.slots,
        {
          slotNumber: newSlotNumber,
          isAvailable: true,
          powerRating: 22,
          connectorType: "Type2",
        },
      ],
    }));
  };

  const removeSlot = (index) => {
    if (form.slots.length === 1) {
      alert("Station must have at least one slot");
      return;
    }
    setForm((f) => ({ ...f, slots: f.slots.filter((_, i) => i !== index) }));
  };

  const updateSlot = (index, field, value) => {
    setForm((f) => ({
      ...f,
      slots: f.slots.map((slot, i) =>
        i === index ? { ...slot, [field]: value } : slot
      ),
    }));
  };

  const submit = (e) => {
    e.preventDefault();
    onSave(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 overflow-y-auto">
      <div className="bg-white rounded shadow max-w-3xl w-full my-8">
        <div className="p-4 border-b flex items-center justify-between sticky top-0 bg-white z-10">
          <h3 className="font-semibold text-lg">
            {isEdit ? "Edit Station" : "Add New Station"}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-6">
          <div className="space-y-4">
            <h4 className="font-medium text-gray-900">Basic Information</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Station Name *
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={onChange}
                  className="w-full border rounded px-3 py-2"
                  placeholder="e.g., Colombo City Center"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Charger Type *
                </label>
                <select
                  name="type"
                  value={form.type}
                  onChange={onChange}
                  className="w-full border rounded px-3 py-2"
                >
                  <option value="AC">AC (Alternating Current)</option>
                  <option value="DC">DC (Direct Current - Fast)</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-1">
                  Station Operator *
                </label>
                {loadingOperators ? (
                  <div className="flex items-center gap-2 text-sm text-gray-600 px-3 py-2 border rounded bg-gray-50">
                    <Loader className="w-4 h-4 animate-spin" />
                    <span>Loading operators...</span>
                  </div>
                ) : (
                  <select
                    name="operatorId"
                    value={form.operatorId}
                    onChange={onChange}
                    className="w-full border rounded px-3 py-2"
                    required
                  >
                    <option value="">Select an operator</option>
                    {operators.map((op) => (
                      <option key={op.operatorId} value={op.operatorId}>
                        {op.name} ({op.operatorId})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-medium text-gray-900">Charging Slots</h4>
              <button
                type="button"
                onClick={addSlot}
                className="px-3 py-1 text-sm rounded bg-emerald-600 text-white hover:bg-emerald-700"
              >
                <Plus className="w-4 h-4 inline mr-1" />
                Add Slot
              </button>
            </div>
            <div className="space-y-3">
              {form.slots.map((slot, index) => (
                <div key={index} className="p-4 border rounded bg-gray-50">
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-medium text-sm">
                      Slot {slot.slotNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeSlot(index)}
                      className="text-red-600 hover:text-red-700 text-sm"
                    >
                      Remove
                    </button>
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
                          updateSlot(
                            index,
                            "powerRating",
                            parseFloat(e.target.value)
                          )
                        }
                        className="w-full border rounded px-2 py-1 text-sm"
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
                        className="w-full border rounded px-2 py-1 text-sm"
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
                        />
                        Available
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="active"
              type="checkbox"
              name="active"
              checked={form.active}
              onChange={onChange}
            />
            <label htmlFor="active" className="text-sm font-medium">
              Station is Active
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 rounded bg-gray-100 hover:bg-gray-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 rounded bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {isEdit ? "Update Station" : "Create Station"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ScheduleModal({ station, onClose, onSave }) {
  const [rows, setRows] = useState(station.schedule || []);

  const addRow = () =>
    setRows((r) => [...r, { dayOfWeek: "Mon", start: "08:00", end: "18:00" }]);
  const removeRow = (idx) => setRows((r) => r.filter((_, i) => i !== idx));
  const update = (idx, key, val) =>
    setRows((r) =>
      r.map((row, i) => (i === idx ? { ...row, [key]: val } : row))
    );
  const submit = (e) => {
    e.preventDefault();
    onSave(rows);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="bg-white rounded shadow max-w-xl w-full">
        <div className="p-4 border-b flex items-center justify-between">
          <h3 className="font-semibold">Edit Schedule - {station.name}</h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <X className="w-5 h-5" />
          </button>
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
                      <select
                        value={r.dayOfWeek}
                        onChange={(e) =>
                          update(idx, "dayOfWeek", e.target.value)
                        }
                        className="border rounded px-2 py-1"
                      >
                        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
                          (d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          )
                        )}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="time"
                        value={r.start}
                        onChange={(e) => update(idx, "start", e.target.value)}
                        className="border rounded px-2 py-1"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="time"
                        value={r.end}
                        onChange={(e) => update(idx, "end", e.target.value)}
                        className="border rounded px-2 py-1"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() => removeRow(idx)}
                        className="px-3 py-1.5 rounded bg-red-600 text-white hover:bg-red-700"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td className="px-3 py-3 text-gray-500" colSpan={4}>
                      No schedule rows. Add one.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="flex justify-between">
            <button
              type="button"
              onClick={addRow}
              className="px-4 py-2 rounded bg-gray-100 hover:bg-gray-200"
            >
              Add Row
            </button>
            <div className="flex gap-2">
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
          </div>
        </form>
      </div>
    </div>
  );
}
