import { createContext, useContext, useState, useEffect } from 'react'
import api from '../services/api'

const AuthContext = createContext()

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // On app load, try to fetch the user using the cookie
  // if cookie is valid → user is logged in
  // if cookie is missing/expired → user is logged out
  useEffect(() => {
    fetchUser()
  }, [])

  const fetchUser = async () => {
    try {
      const { data } = await api.get('/api/auth/me')
      setUser(data.user)
    } catch (error) {
      // cookie missing or expired — user is not logged in
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  const login = async (email, password) => {
    // server sets the cookie automatically in the response, but we also save the token
    const { data } = await api.post('/api/auth/login', { email, password })
    if (data.token) localStorage.setItem('token', data.token)
    setUser(data.user)
    return data
  }

  const register = async (name, email, password) => {
    // server sets the cookie automatically in the response, but we also save the token
    const { data } = await api.post('/api/auth/register', { name, email, password })
    if (data.token) localStorage.setItem('token', data.token)
    setUser(data.user)
    return data
  }

  const logout = async () => {
    try {
      // server clears the cookie from its side
      await api.post('/api/auth/logout')
    } catch (error) {
      console.error('Logout error', error)
    } finally {
      localStorage.removeItem('token')
      setUser(null)
    }
  }

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)    