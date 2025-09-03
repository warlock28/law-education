import React, { useEffect, useState, useContext } from 'react'
import { AuthContext } from '../../context/AuthContext'
import { getUserProgressSummary } from '../../services/courses'
import Loading from '../common/Loading'

const ProgressCard = () => {
  const { token } = useContext(AuthContext)
  const [progress, setProgress] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getUserProgressSummary(token)
      .then(data => setProgress(data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [token])

  if (loading) return <Loading />

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <h2 className="text-xl font-semibold text-gray-800 mb-4">Learning Progress</h2>
      <p className="text-gray-700">Completed Modules: <span className="font-bold">{progress.completedModules}</span></p>
      <p className="text-gray-700 mt-2">Overall Progress: <span className="font-bold">{progress.overallProgress}%</span></p>
      <p className="text-gray-700 mt-2">Study Streak: <span className="font-bold">{progress.learningStreak.current} days</span></p>
    </div>
)
}
export default ProgressCard
