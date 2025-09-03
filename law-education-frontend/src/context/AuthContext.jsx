import React, { createContext, useState, useEffect } from 'react'
import api from '../hooks/useApi'

export const AuthContext = createContext()

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(localStorage.getItem('token'))
  const [loading, setLoading] = useState(!!token)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (token) fetchProfile()
    // eslint-disable-next-line
  }, [token])

  const fetchProfile = async () => {
    try {
      setLoading(true)
      const { data } = await api.get('/user/profile')
      setUser(data.userData)
    } catch {
      logoutUser()
    } finally {
      setLoading(false)
    }
  }

  const loginUser = async ({ email, password }) => {
    try {
      setLoading(true)
      const { data } = await api.post('/user/login', { email, password })
      setToken(data.token)
      localStorage.setItem('token', data.token)
      setUser(data.user)
      return true
    } catch (err) {
      setError(err.response?.data?.message || err.message)
      return false
    } finally {
      setLoading(false)
    }
  }

  const registerUser = async (form) => {
    try {
      setLoading(true)
      const { data } = await api.post('/user/register', form)
      setToken(data.token)
      localStorage.setItem('token', data.token)
      setUser(data.user)
      return true
    } catch (err) {
      setError(err.response?.data?.message || err.message)
      return false
    } finally {
      setLoading(false)
    }
  }

  const logoutUser = () => {
    setUser(null)
    setToken(null)
    localStorage.removeItem('token')
  }

  return (
    <AuthContext.Provider value={{
      user, token, loading, error,
      loginUser, registerUser, logoutUser, setUser
    }}>
      {children}
    </AuthContext.Provider>
  )
}
