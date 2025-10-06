import axios from "axios";
import { createBrowserHistory } from "history";

/**
 * Axios wrapper with:
 * - BaseURL via VITE_API_BASE_URL env or default
 * - Authorization header injection
 * - 401 handling
 */

export const history = createBrowserHistory();

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5108/api",
  timeout: 15000,
});

export function setAuthToken(token) {
  if (token) {
    api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common["Authorization"];
  }
}

// Interceptor to handle 401 and refresh if needed
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401) {
      // Clear auth and redirect to login
      localStorage.removeItem("auth");
      delete api.defaults.headers.common["Authorization"];
      // Best-effort redirect
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(err);
  }
);

// Convenience API helpers used by pages

// Auth
export const AuthAPI = {
  login: (payload) => api.post("/auth/login", payload),
};

// EV Owners API (Backoffice only)
export const OwnersAPI = {
  // Get all EV owners
  list: (params = {}) => api.get("/EvOwner", { params }),

  // Add new EV owner (backoffice)
  create: (payload) => api.post("/EvOwner/backoffice/add", payload),

  // Update EV owner by NIC
  update: (nic, payload) =>
    api.put(`/EvOwner/${encodeURIComponent(nic)}`, payload),

  // Get single EV owner by NIC
  get: (nic) => api.get(`/EvOwner/${encodeURIComponent(nic)}`),

  // Delete EV owner (if your backend supports it)
  remove: (nic) => api.delete(`/EvOwner/${encodeURIComponent(nic)}`),

  // Activate EV owner
  activate: (nic) =>
    api.patch(`/EvOwner/${encodeURIComponent(nic)}/reactivate`),

  // Deactivate EV owner
  deactivate: (nic) =>
    api.patch(`/EvOwner/${encodeURIComponent(nic)}/deactivate`),
};

// Station Operator Invitations API (Backoffice only)
export const OperatorInvitationsAPI = {
  // Send invitation to new operator
  sendInvite: (payload) =>
    api.post("/StationOperatorInvitation/invite", payload),

  // Get all pending invitations
  listPending: () => api.get("/StationOperatorInvitation/pending"),

  // Verify invitation token (public)
  verifyToken: (token) => api.get(`/StationOperatorInvitation/verify/${token}`),

  // Complete registration (public)
  completeRegistration: (payload) =>
    api.post("/StationOperatorInvitation/register", payload),

  // Resend invitation
  resend: (payload) => api.post("/StationOperatorInvitation/resend", payload),

  // Delete/cancel invitation
  delete: (invitationId) =>
    api.delete(`/StationOperatorInvitation/${invitationId}`),
};

// Stations (Backoffice + Operator)
export const StationsAPI = {
  lists: () => api.get("/Station/operators"),
  list: (params = {}) => api.get("/Station", { params }),
  create: (payload) => api.post("/Station", payload),
  update: (id, payload) => api.put(`/Station/backoffice/${id}`, payload),
  deactivate: (id) => api.post(`/Station/${id}/deactivate`), // server should block if active bookings exist
  updateSchedule: (id, payload) => api.put(`/Station/${id}/schedule`, payload),
};

// Station Operator specific APIs
export const StationOperatorAPI = {
  // Get stations owned by the logged-in operator
  list: () => api.get("/Station/operator/stations"),

  // Update station (operator can only update their own stations)
  update: (stationId, payload) => api.put(`/Station/${stationId}`, payload),
};

// Bookings (Backoffice)
export const BookingsAPI = {
  // Get all bookings
  list: (params = {}) => api.get("/Booking/backoffice/all", { params }),

  // Get EV Owners dropdown for booking form
  getEvOwnersDropdown: () => api.get("/EvOwner/dropdown"),
  getStationDropdown: () => api.get("/Station/dropdown"),

  // Create new booking (backoffice)
  create: (payload) => api.post("/Booking/backoffice", payload),

  // Update existing booking (backoffice)
  update: (bookingId, payload) =>
    api.put(`/Booking/backoffice/${bookingId}`, payload),

  // Delete booking (backoffice)
  delete: (bookingId, reason = "") =>
    api.delete(`/Booking/backoffice/${bookingId}`, {
      headers: {
        "Content-Type": "application/json",
      },
      data: { reason }, // Send data payload with DELETE request
    }),

  // Get single booking by ID (if needed)
  get: (bookingId) => api.get(`/Booking/${bookingId}`),
};
