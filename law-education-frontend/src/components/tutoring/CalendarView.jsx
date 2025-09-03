import React, { useEffect, useState } from 'react'
import { getInstructorAvailability } from '../../services/sessions'
import Loading from '../common/Loading'

const CalendarView = ({ instructorId }) => {
  const [slots, setSlots] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!instructorId) {
      setSlots([])
      setLoading(false)
      return
    }
    const fetchAvailability = async () => {
      setLoading(true)
      try {
        const data = await getInstructorAvailability(instructorId)
        setSlots(data.availability)
      } catch (err) {
        setSlots([])
      } finally {
        setLoading(false)
      }
    }
    fetchAvailability()
  }, [instructorId])

  if (loading) return <Loading />

  return (
    <div className="bg-white shadow rounded-lg p-4 max-h-96 overflow-y-auto">
      <h2 className="font-semibold mb-4">Available Slots</h2>
      {slots.length === 0 ? (
        <p>No available slots.</p>
      ) : (
        <ul className="space-y-2">
          {slots.map((slot, index) => (
            <li key={index}>
              <strong>{new Date(slot.start).toLocaleString()}</strong> - {new Date(slot.end).toLocaleTimeString()}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default CalendarView
