import React from 'react'
import { Link } from 'react-router-dom'

/**
 * 404 page
 */
export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-24">
      <div className="text-7xl">😕</div>
      <h2 className="text-2xl font-semibold mt-4">Page not found</h2>
      <p className="text-gray-600 mt-2">The page you are looking for doesn’t exist.</p>
      <Link to="/" className="mt-6 px-4 py-2 rounded bg-emerald-600 text-white hover:bg-emerald-700">Go Home</Link>
    </div>
  )
}