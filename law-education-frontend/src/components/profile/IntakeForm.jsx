import React, { useState, useContext } from 'react'
import { completeIntake } from '../../services/auth'
import { AuthContext } from '../../context/AuthContext'
import Loading from '../common/Loading'

const IntakeForm = () => {
  const { token } = useContext(AuthContext)
  const [form, setForm] = useState({
    weakAreas: '',
    careerGoals: '',
    targetLawSchools: '',
    preferredTutoringSchedule: '',
    preferredSessionLength: 60,
    studyGoals: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(null)
    try {
      await completeIntake(form, token)
      setSuccess('Intake completed successfully.')
    } catch (e) {
      setError(e.message || 'Intake submission failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-xl mx-auto bg-white p-6 rounded shadow space-y-6 mt-10">
      <h2 className="text-2xl font-semibold text-gray-800">Diagnostic Intake</h2>

      {error && <p className="text-red-600">{error}</p>}
      {success && <p className="text-green-600">{success}</p>}

      <div>
        <label className="block mb-1 font-medium" htmlFor="weakAreas">Weak Areas (comma separated)</label>
        <input
          id="weakAreas"
          name="weakAreas"
          value={form.weakAreas}
          onChange={handleChange}
          required
          className="w-full border border-gray-300 rounded px-3 py-2"
        />
      </div>

      <div>
        <label className="block mb-1 font-medium" htmlFor="careerGoals">Career Goals</label>
        <input
          id="careerGoals"
          name="careerGoals"
          value={form.careerGoals}
          onChange={handleChange}
          className="w-full border border-gray-300 rounded px-3 py-2"
        />
      </div>

      <div>
        <label className="block mb-1 font-medium" htmlFor="targetLawSchools">Target Law Schools</label>
        <input
          id="targetLawSchools"
          name="targetLawSchools"
          value={form.targetLawSchools}
          onChange={handleChange}
          className="w-full border border-gray-300 rounded px-3 py-2"
        />
      </div>

      <div>
        <label className="block mb-1 font-medium" htmlFor="preferredTutoringSchedule">Preferred Tutoring Schedule</label>
        <input
          id="preferredTutoringSchedule"
          name="preferredTutoringSchedule"
          value={form.preferredTutoringSchedule}
          onChange={handleChange}
          className="w-full border border-gray-300 rounded px-3 py-2"
        />
      </div>

      <div>
        <label className="block mb-1 font-medium" htmlFor="preferredSessionLength">Preferred Session Length (minutes)</label>
        <input
          id="preferredSessionLength"
          name="preferredSessionLength"
          type="number"
          min={30}
          value={form.preferredSessionLength}
          onChange={handleChange}
          className="w-full border border-gray-300 rounded px-3 py-2"
        />
      </div>

      <div>
        <label className="block mb-1 font-medium" htmlFor="studyGoals">Study Goals</label>
        <textarea
          id="studyGoals"
          name="studyGoals"
          value={form.studyGoals}
          onChange={handleChange}
          rows={4}
          className="w-full border border-gray-300 rounded px-3 py-2"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="bg-primary-600 text-white py-2 px-6 rounded hover:bg-primary-700 transition disabled:opacity-60"
      >
        {loading ? 'Submitting...' : 'Submit Intake'}
      </button>
    </form>
  )
}

export default IntakeForm
