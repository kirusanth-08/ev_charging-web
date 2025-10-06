import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Owners from './pages/Owners.jsx'
import Operators from './pages/Operators.jsx'
import Stations from './pages/Stations.jsx'
import Bookings from './pages/Bookings.jsx'
import NotFound from './pages/NotFound.jsx'
import PrivateRoute from './routes/PrivateRoute.jsx'
import StationOperation from './pages/StationOperation.jsx'
import Navbar from './components/Navbar.jsx'
import Sidebar from './components/Sidebar.jsx'
import { useAuth } from './context/AuthContext.jsx'
import RegisterOperator from './pages/RegisterOperator.jsx'
import StationOperatorBooking from './pages/StationOperatorBooking.jsx'

/**
 * App root: Defines routes and layout.
 * Shows Navbar/Sidebar when authenticated; Login page otherwise.
 */
export default function App() {
  const { isAuthenticated } = useAuth()

  return (
    <div className="min-h-screen">
      {isAuthenticated && <Navbar />}
      <div className="flex">
        {isAuthenticated && <Sidebar />}
        <main className={`flex-1 ${isAuthenticated ? 'p-4 md:p-6' : ''}`}>
          <Routes>
            <Route path="/login" element={<Login />} />

            <Route element={<PrivateRoute />}>
              <Route index element={<Dashboard />} />
              <Route
                path="/owners"
                element={
                  <PrivateRoute allowedRoles={['Backoffice']}>
                    <Owners />
                  </PrivateRoute>
                }
              />
                  <Route
                path="/operators"
                element={
                  <PrivateRoute allowedRoles={['Backoffice']}>
                    <Operators />
                  </PrivateRoute>
                }
              />
              <Route
                path="/stations"
                element={
                  <PrivateRoute allowedRoles={['Backoffice', 'StationOperator']}>
                    <Stations />
                  </PrivateRoute>
                }
              />
              <Route
                path="/stationOperator"
                element={
                  <PrivateRoute allowedRoles={['Backoffice', 'StationOperator']}>
                    <StationOperation/>
                  </PrivateRoute>
                }
              />
              <Route
                path="/bookings"
                element={
                  <PrivateRoute allowedRoles={['Backoffice', 'StationOperator']}>
                    <Bookings />
                  </PrivateRoute>
                }
              />

                  <Route
                path="/stationOperator/booking"
                element={
                  <PrivateRoute allowedRoles={['StationOperator']}>
                    <StationOperatorBooking />
                  </PrivateRoute>
                }
              />
            </Route>

            <Route path="/register-operator" element={< RegisterOperator/>} />
            <Route path="/404" element={<NotFound />} />
            <Route path="*" element={<Navigate to={isAuthenticated ? "/404" : "/login"} replace />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}