import React, { useEffect, useState, useContext } from 'react'
import Loading from '../components/common/Loading'
import SessionCard from '../components/tutoring/SessionCard'
import { AuthContext } from '../context/AuthContext'
import { getMySessions } from '../services/sessions'

const MySessions = () => {
  const { token } = useContext(AuthContext)
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getMySessions(token)
      .then(data => setSessions(data.sessions))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [token])

  const handleCancel = async (sessionId) => {
    // Implement cancel session logic here if backend supports it
  }

  if (loading) return <Loading />
  if (sessions.length === 0) return <p className="text-center mt-6">No sessions booked.</p>

  return (
    <div className="max-w-7xl mx-auto p-6">
      <h1 className="text-3xl font-semibold mb-6">My Sessions</h1>
      <div className="space-y-6">
        {sessions.map(session => (
          <SessionCard key={session._id} session={session} onCancel={handleCancel} />
        ))}
      </div>
    </div>
  )
}

export default MySessions
