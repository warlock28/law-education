import React, { useState, useContext } from 'react'
import { AuthContext } from '../../context/AuthContext'
import { markLessonCompleted } from '../../services/courses'

const CoursePlayer = ({ modules, courseId }) => {
  const { token } = useContext(AuthContext)
  const [currentModule, setCurrentModule] = useState(0)
  const [currentLesson, setCurrentLesson] = useState(0)

  const lesson = modules[currentModule].lessons[currentLesson]

  const handleComplete = async () => {
    try {
      await markLessonCompleted({ courseId, moduleIndex: currentModule, lessonIndex: currentLesson }, token)
      const nextLesson = currentLesson + 1
      if (nextLesson < modules[currentModule].lessons.length) {
        setCurrentLesson(nextLesson)
      } else if (currentModule + 1 < modules.length) {
        setCurrentModule(currentModule + 1)
        setCurrentLesson(0)
      }
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className="flex flex-col md:flex-row gap-6">
      <div className="flex-1">
        {lesson.type === 'video' ? (
          <video src={lesson.content.videoUrl} controls className="w-full rounded-lg shadow-md" />
        ) : (
          <p className="text-gray-600">Non-video lesson content.</p>
        )}
        <button
          onClick={handleComplete}
          className="mt-4 bg-primary-600 text-white px-4 py-2 rounded hover:bg-primary-700 transition"
        >
          Mark Complete
        </button>
      </div>
      <aside className="md:w-1/4 bg-white shadow rounded-lg p-4 overflow-auto h-96">
        {modules.map((mod, mi) => (
          <div key={mod._id} className="mb-4">
            <h4 className="font-semibold text-gray-800">{mod.title}</h4>
            <ul className="mt-2 space-y-1">
              {mod.lessons.map((les, li) => (
                <li
                  key={les._id}
                  onClick={() => {
                    setCurrentModule(mi)
                    setCurrentLesson(li)
                  }}
                  className={`cursor-pointer px-2 py-1 rounded ${
                    mi === currentModule && li === currentLesson
                      ? 'bg-primary-100 text-primary-800'
                      : 'hover:bg-gray-100'
                  }`}
                >
                  {les.title}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </aside>
    </div>
)
}
export default CoursePlayer
