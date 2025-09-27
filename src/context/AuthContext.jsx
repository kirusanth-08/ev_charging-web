import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, setAuthToken } from '../services/api.js'

/**
 * AuthContext provides authentication state and actions to the app.
 * Stores JWT + user info (including role) in localStorage.
 */

const AuthContext = createContext(null)

const STORAGE_KEY = 'auth'

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null)
  const [user, setUser] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    // Load from localStorage on boot
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        setToken(parsed.token)
        setUser(parsed.user)
        setAuthToken(parsed.token)
      } catch {
        localStorage.removeItem(STORAGE_KEY)
      }
    }
  }, [])

  const isAuthenticated = !!token

  const login = async (emailOrUsername, password, role) => {
    // role is explicitly selected in UI, pass to backend or validate client-side
    const { data } = await api.post('/auth/login', {
      username: emailOrUsername,
      password,
      role
    })
    // Expecting backend returns: { token, user: { id, name, email, role } }
    const { token: tkn, user: usr } = data
    if (!usr?.role || usr.role !== role) {
      // Optional: enforce role match if backend doesn't
      throw new Error('Role mismatch. Please select the correct role.')
    }
    setToken(tkn)
    setUser(usr)
    setAuthToken(tkn)
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ token: tkn, user: usr }))
    navigate('/', { replace: true })
  }

  const logout = () => {
    setToken(null)
    setUser(null)
    setAuthToken(null)
    localStorage.removeItem(STORAGE_KEY)
    navigate('/login', { replace: true })
  }

  const value = useMemo(() => ({
    token, user, isAuthenticated, login, logout
  }), [token, user, isAuthenticated])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}