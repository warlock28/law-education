import React, { useState, useContext } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { AuthContext } from '../../context/AuthContext'
import Loading from '../common/Loading'

const Register = () => {
  const navigate = useNavigate()
  const { registerUser, loading: authLoading, error } = useContext(AuthContext)
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    currentStatus: 'Pre-Law Student',
    examType: 'LSAT'
  })

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const success = await registerUser(form)
    if (success) navigate('/dashboard')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      {authLoading && <Loading />}
      <div className="bg-white shadow-md rounded-lg p-8 w-full max-w-lg">
        <h2 className="text-2xl font-semibold text-gray-800 mb-6 text-center">
          Create Your Account
        </h2>
        {error && (
          <div className="bg-red-100 text-red-700 p-3 rounded mb-4">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-gray-700 mb-1">Full Name</label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-gray-700 mb-1">Email</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-gray-700 mb-1">Password</label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-gray-700 mb-1">Current Status</label>
            <select
              name="currentStatus"
              value={form.currentStatus}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option>Pre-Law Student</option>
              <option>Current Law Student</option>
              <option>Law Graduate</option>
              <option>Bar Exam Candidate</option>
              <option>Attorney</option>
            </select>
          </div>
          <div>
            <label className="block text-gray-700 mb-1">Exam Type</label>
            <select
              name="examType"
              value={form.examType}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option>LSAT</option>
              <option>Bar Exam</option>
              <option>Both</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={authLoading}
            className="w-full bg-primary-600 text-white py-2 rounded hover:bg-primary-700 transition disabled:opacity-60"
          >
            {authLoading ? 'Registering...' : 'Register'}
          </button>
        </form>
        <p className="mt-4 text-center text-gray-600">
          Already have an account?{' '}
          <Link to="/login" className="text-primary-600 hover:underline">
            Login
          </Link>
        </p>
      </div>
    </div>
)
}
export default Register
