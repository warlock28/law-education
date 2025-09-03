import { useState, useEffect } from 'react'
import api from './useApi'

export const useUpcomingSessions = () => {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchSessions = async () => {
      setLoading(true)
      try {
        const { data } = await api.get('/session/my-sessions', { params: { upcoming: true } })
        setSessions(data.sessions)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchSessions()
  }, [])

  return { sessions, loading }
}

export const useMySessions = () => {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchSessions = async () => {
      setLoading(true)
      try {
        const { data } = await api.get('/session/my-sessions')
        setSessions(data.sessions)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchSessions()
  }, [])

  return { sessions, loading }
}

export const useBookSession = () => {
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  const book = async (payload) => {
    setLoading(true)
    setError(null)
    try {
      const { data } = await api.post('/session/book', payload)
      return data.session
    } catch (err) {
      setError(err.response?.data?.message || err.message)
      throw err
    } finally {
      setLoading(false)
    }
  }

  return { book, loading, error }
}

export default useSessions
