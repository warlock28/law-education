import React, { useState, useEffect, useContext } from 'react'
import { AuthContext } from '../../context/AuthContext'
import { updateProfile } from '../../services/auth'
import Loading from '../common/Loading'

const ProfileForm = () => {
  const { user, token, setUser } = useContext(AuthContext)
  const [form, setForm] = useState(null)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        currentStatus: user.currentStatus || '',
        examType: user.examType || ''
      })
    }
  }, [user])

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(null)
    try {
      const updated = await updateProfile(form, token)
      setUser(updated.user)
      setSuccess('Profile updated successfully.')
    } catch (e) {
      setError(e.message || 'Failed to update profile.')
    } finally {
      setLoading(false)
    }
  }

  if (!form) return <Loading />

  return (
    <form onSubmit={handleSubmit} className="max-w-xl mx-auto bg-white p-6 rounded shadow space-y-6">
      <h2 className="text-2xl font-semibold text-gray-800">Edit Profile</h2>

      {error && <p className="text-red-600">{error}</p>}
      {success && <p className="text-green-600">{success}</p>}

      <div>
        <label className="block mb-1 font-medium" htmlFor="name">Full Name</label>
        <input
          id="name"
          name="name"
          value={form.name}
          onChange={handleChange}
          required
          className="w-full border border-gray-300 rounded px-3 py-2"
        />
      </div>

      <div>
        <label className="block mb-1 font-medium" htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          value={form.email}
          readOnly
          className="w-full border border-gray-300 rounded px-3 py-2 bg-gray-100 cursor-not-allowed"
        />
      </div>

      <div>
        <label className="block mb-1 font-medium" htmlFor="phone">Phone</label>
        <input
          id="phone"
          name="phone"
          value={form.phone}
          onChange={handleChange}
          className="w-full border border-gray-300 rounded px-3 py-2"
        />
      </div>

      <div>
        <label className="block mb-1 font-medium" htmlFor="currentStatus">Current Status</label>
        <select
          id="currentStatus"
          name="currentStatus"
          value={form.currentStatus}
          onChange={handleChange}
          required
          className="w-full border border-gray-300 rounded px-3 py-2"
        >
          <option value="">Select status</option>
          <option value="Pre-Law Student">Pre-Law Student</option>
          <option value="Current Law Student">Current Law Student</option>
          <option value="Law Graduate">Law Graduate</option>
          <option value="Bar Exam Candidate">Bar Exam Candidate</option>
          <option value="Attorney">Attorney</option>
        </select>
      </div>

      <div>
        <label className="block mb-1 font-medium" htmlFor="examType">Exam Type</label>
        <select
          id="examType"
          name="examType"
          value={form.examType}
          onChange={handleChange}
          required
          className="w-full border border-gray-300 rounded px-3 py-2"
        >
          <option value="">Select exam type</option>
          <option value="LSAT">LSAT</option>
          <option value="Bar Exam">Bar Exam</option>
          <option value="Both">Both</option>
        </select>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="bg-primary-600 text-white py-2 px-6 rounded hover:bg-primary-700 transition disabled:opacity-60"
      >
        {loading ? 'Saving...' : 'Save Changes'}
      </button>
    </form>
  )
}

export default ProfileForm
