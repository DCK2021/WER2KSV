import { createContext, useContext, useState, useEffect } from 'react'
import API from '../api/axios'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  // Restore session from localStorage on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('user')
    const savedToken = localStorage.getItem('token')
    if (savedUser && savedToken) {
      setUser(JSON.parse(savedUser))
    }
    setLoading(false)
  }, [])

  const showToast = (message, type = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 4000)
  }

  const clearToast = () => setToast(null)

  const login = async (email, password) => {
    try {
      const res = await API.post('/login', { email, password })
      const { user: userData, access_token } = res.data
      localStorage.setItem('token', access_token)
      localStorage.setItem('user', JSON.stringify(userData))
      setUser(userData)
      showToast(`Welcome back, ${userData.name}!`)
      return { success: true }
    } catch (err) {
      const msg = err.response?.data?.error || 'Login failed'
      showToast(msg, 'error')
      return { success: false, error: msg }
    }
  }

  const register = async (name, email, password, role) => {
    try {
      const res = await API.post('/register', { name, email, password, role })
      const { user: userData, access_token } = res.data
      localStorage.setItem('token', access_token)
      localStorage.setItem('user', JSON.stringify(userData))
      setUser(userData)
      showToast('Account created successfully!')
      return { success: true }
    } catch (err) {
      const msg = err.response?.data?.error || 'Registration failed'
      showToast(msg, 'error')
      return { success: false, error: msg }
    }
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
    showToast('Logged out successfully')
  }

  const value = {
    user,
    loading,
    toast,
    login,
    register,
    logout,
    showToast,
    clearToast
  }

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
