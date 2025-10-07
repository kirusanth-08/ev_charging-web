import React, { useEffect, useState } from "react";
import { BookingsAPI, OwnersAPI, StationsAPI } from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { Link } from "react-router-dom";

/**
 * Dashboard:
 * - Shows counts: Total EV Owners, Active Stations, Upcoming Reservations
 * - Quick actions buttons
 * Fetches lists and derives counts client-side.
 */
export default function Dashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState({
    owners: 0,
    activeStations: 0,
    upcoming: 0,
  });
  const [err, setErr] = useState(null);

  useEffect(() => {
    let ignore = false;
    async function load() {
      setLoading(true);
      setErr(null);
      try {
        const [ownersRes, stationsRes, bookingsRes] = await Promise.all([
          // Backoffice may access owners; operator might be restricted on backend. If 403, ignore.
          OwnersAPI.list().catch(() => ({ data: [] })),
          StationsAPI.list(),
          BookingsAPI.list({ status: "pending" }).catch(() => ({ data: [] })),
        ]);
        if (ignore) return;
        const owners = Array.isArray(ownersRes.data)
          ? ownersRes.data
          : ownersRes.data?.items ?? [];
        const stations = Array.isArray(stationsRes.data)
          ? stationsRes.data
          : stationsRes.data?.items ?? [];
        const bookings = Array.isArray(bookingsRes.data)
          ? bookingsRes.data
          : bookingsRes.data?.items ?? [];

        const activeStations = stations.filter(
          (s) => s.active !== false
        ).length;
        const now = new Date();
        const upcoming = bookings.filter(
          (b) => new Date(b.startTime) > now
        ).length;

        setCounts({
          owners: owners.length,
          activeStations,
          upcoming,
        });
      } catch (e) {
        setErr(e?.response?.data?.message || e.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold text-emerald-800">Dashboard</h2>
      {err && <div className="p-3 bg-red-50 text-red-700 rounded">{err}</div>}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard title="Total EV Owners" value={counts.owners} icon="users" />
        <StatCard
          title="Active Charging Stations"
          value={counts.activeStations}
          icon="charging"
        />
        <StatCard
          title="Upcoming Reservations"
          value={counts.upcoming}
          icon="calendar"
        />
      </div>

      <div className="bg-gradient-to-r from-emerald-50 to-green-50 p-6 rounded-lg border border-emerald-100">
        <h3 className="text-lg font-semibold mb-4 text-emerald-800">
          Quick actions
        </h3>
        <div className="flex flex-wrap gap-3">
          {user?.role === "Backoffice" && (
            <Link
              to="/owners"
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-emerald-500 to-green-500 
                       text-white hover:from-emerald-600 hover:to-green-600 
                       transition-all duration-200 shadow-sm hover:shadow-md"
            >
              Manage EV Owners
            </Link>
          )}
          <Link
            to="/stations"
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-emerald-500 to-green-500 
                     text-white hover:from-emerald-600 hover:to-green-600 
                     transition-all duration-200 shadow-sm hover:shadow-md"
          >
            Manage Stations
          </Link>
          <Link
            to="/bookings"
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-emerald-500 to-green-500 
                     text-white hover:from-emerald-600 hover:to-green-600 
                     transition-all duration-200 shadow-sm hover:shadow-md"
          >
            Manage Bookings
          </Link>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon }) {
  const icons = {
    users: (
      <svg
        className="w-8 h-8 text-emerald-600"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
        />
      </svg>
    ),
    charging: (
      <svg
        className="w-8 h-8 text-emerald-600"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M13 10V3L4 14h7v7l9-11h-7z"
        />
      </svg>
    ),
    calendar: (
      <svg
        className="w-8 h-8 text-emerald-600"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
        />
      </svg>
    ),
  };

  return (
    <div
      className="bg-gradient-to-br from-white to-emerald-50 rounded-lg shadow-md p-6 
                    border border-emerald-100 hover:shadow-lg transition-shadow duration-200"
    >
      <div className="flex justify-between items-start">
        <div>
          <div className="text-sm text-emerald-600 font-medium mb-1">
            {title}
          </div>
          <div className="text-3xl font-bold text-emerald-900">{value}</div>
        </div>
        {icons[icon]}
      </div>
    </div>
  );
}
