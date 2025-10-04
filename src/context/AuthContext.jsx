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
  const [loading, setLoading] = useState(true) // Add loading state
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
    setLoading(false) // Mark initialization as complete
  }, [])

  const isAuthenticated = !!token

  const login = async (emailOrUsername, password, role) => {
    const { data } = await api.post('/auth/login', {
      username: emailOrUsername,
      password,
      role
    })

    // API wraps response => { success, message, data }
    const { token: tkn, role: backendRole, username } = data.data

    if (!backendRole || backendRole !== role) {
      throw new Error('Role mismatch. Please select the correct role.')
    }

    const usr = { username, role: backendRole }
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
    token, user, isAuthenticated, loading, login, logout
  }), [token, user, isAuthenticated, loading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}