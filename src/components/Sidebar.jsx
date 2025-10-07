import React from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Sidebar() {
  const { user } = useAuth();
  const isBackoffice = user?.role === "Backoffice";
  const isOperator = user?.role === "StationOperator";

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200
     ${
       isActive
         ? "bg-gradient-to-r from-emerald-500 to-green-500 text-white shadow-md"
         : "text-gray-600 hover:bg-emerald-50 hover:text-emerald-700"
     }`;

  const iconClass = "w-5 h-5";

  return (
    <aside className="w-64 hidden md:block bg-gradient-to-b from-white to-emerald-50 min-h-[calc(100vh-56px)] border-r border-emerald-100">
      <div className="p-6">
        <nav className="space-y-2">
          <NavLink to="/" end className={linkClass}>
            <svg
              className={iconClass}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
              />
            </svg>
            Dashboard
          </NavLink>

          {isBackoffice && (
            <NavLink to="/owners" className={linkClass}>
              <svg
                className={iconClass}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                />
              </svg>
              EV Owners
            </NavLink>
          )}

          {isBackoffice && (
            <NavLink to="/operators" className={linkClass}>
              <svg
                className={iconClass}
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
              EV Operators
            </NavLink>
          )}

          {(isBackoffice || isOperator) && (
            <NavLink
              to={isOperator ? "/stationOperator" : "/stations"}
              className={linkClass}
            >
              <svg
                className={iconClass}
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
              Stations
            </NavLink>
          )}

          {isBackoffice && (
            <NavLink to="/bookings" className={linkClass}>
              <svg
                className={iconClass}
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
              Bookings
            </NavLink>
          )}
        </nav>
      </div>
    </aside>
  );
}
