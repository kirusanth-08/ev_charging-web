import React from "react";
import { useAuth } from "../context/AuthContext.jsx";

/**
 * Navbar with role-aware display and logout button.
 */
export default function Navbar() {
  const { user, logout } = useAuth();
  return (
    <nav className="bg-gradient-to-r from-emerald-600 to-green-500 shadow-lg sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
            <svg
              className="w-6 h-6 text-white"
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
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-wide">
              EV Charging Station
            </h1>
            <p className="text-xs text-emerald-100">
              {user?.role?.charAt(0).toUpperCase() + user?.role?.slice(1)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-white/90">
            {user?.name || user?.email}
          </span>
          <button
            onClick={logout}
            className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 
                     text-white text-sm transition-colors duration-200 
                     border border-white/20 hover:border-white/30"
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}
