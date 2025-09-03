import React, { useState, useEffect, useContext } from 'react'
import { bookSession, getInstructors } from '../../services/sessions'
import { AuthContext } from '../../context/AuthContext'
import Loading from '../common/Loading'
import InstructorCard from './InstructorCard'

const SessionBooking = () => {
  const { token } = useContext(AuthContext)
  const [instructors, setInstructors] = useState([])
  const [selectedInstructor, setSelectedInstructor] = useState(null)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({
    title: '',
    subject: '',
    stage: 1,
    scheduledDate: '',
    startTime: '',
    duration: 60,
    description: ''
  })
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)

  useEffect(() => {
    const fetchInstructors = async () => {
      try {
        const data = await getInstructors()
        setInstructors(data.instructors)
      } catch {
        setError('Failed to load instructors.')
      } finally {
        setLoading(false)
      }
    }
    fetchInstructors()
  }, [])

  const handleChange = e =>
    setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async e => {
    e.preventDefault()
    if (!selectedInstructor) {
      setError('Please select an instructor.')
      return
    }
    try {
      await bookSession({ ...form, instructor: selectedInstructor._id }, token)
      setSuccess('Session booked successfully.')
      setError(null)
    } catch (err) {
      setError('Booking failed. Please try again.')
      setSuccess(null)
    }
  }

  if (loading) return <Loading />

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white shadow rounded">
      <h2 className="text-2xl font-semibold mb-4">Book a Tutoring Session</h2>
      {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">{error}</div>}
      {success && <div className="mb-4 p-3 bg-green-100 text-green-700 rounded">{success}</div>}
      
      <div className="mb-6 flex flex-wrap gap-4">
        {instructors.map(inst => (
          <InstructorCard
            key={inst._id}
            instructor={inst}
            selected={selectedInstructor?._id === inst._id}
            onSelect={() => setSelectedInstructor(inst)}
          />
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block mb-1 font-medium">Session Title</label>
          <input
            type="text"
            name="title"
            value={form.title}
            onChange={handleChange}
            required
            className="w-full border border-gray-300 rounded px-3 py-2 focus:ring focus:ring-primary-500"
          />
        </div>
        <div>
          <label className="block mb-1 font-medium">Subject</label>
          <input
            type="text"
            name="subject"
            value={form.subject}
            onChange={handleChange}
            required
            className="w-full border border-gray-300 rounded px-3 py-2 focus:ring focus:ring-primary-500"
          />
        </div>
        <div>
          <label className="block mb-1 font-medium">Stage</label>
          <select
            name="stage"
            value={form.stage}
            onChange={handleChange}
            className="w-full border border-gray-300 rounded px-3 py-2 focus:ring focus:ring-primary-500"
          >
            <option value={1}>LSAT</option>
            <option value={2}>Law School</option>
            <option value={3}>Bar Exam</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block mb-1 font-medium">Date</label>
            <input
              type="date"
              name="scheduledDate"
              value={form.scheduledDate}
              onChange={handleChange}
              required
              className="w-full border border-gray-300 rounded px-3 py-2 focus:ring focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block mb-1 font-medium">Start Time</label>
            <input
              type="time"
              name="startTime"
              value={form.startTime}
              onChange={handleChange}
              required
              className="w-full border border-gray-300 rounded px-3 py-2 focus:ring focus:ring-primary-500"
            />
          </div>
        </div>
        <div>
          <label className="block mb-1 font-medium">Duration (minutes)</label>
          <input
            type="number"
            name="duration"
            value={form.duration}
            min={30}
            max={180}
            onChange={handleChange}
            className="w-full border border-gray-300 rounded px-3 py-2 focus:ring focus:ring-primary-500"
          />
        </div>
        <div>
          <label className="block mb-1 font-medium">Description</label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            className="w-full border border-gray-300 rounded px-3 py-2 focus:ring focus:ring-primary-500"
          />
        </div>
        <button
          type="submit"
          className="bg-primary-600 text-white rounded px-6 py-2 hover:bg-primary-700 transition"
        >
          Book Session
        </button>
      </form>
    </div>
  )
}

export default SessionBooking
