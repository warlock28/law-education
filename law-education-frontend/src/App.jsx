import React from 'react'
import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { CourseProvider } from './context/CourseContext'
import { NotificationProvider } from './context/NotificationContext'

import Header from './components/common/Header'
import Footer from './components/common/Footer'
import ProtectedRoute from './components/auth/ProtectedRoute'

import Home from './pages/Home'
import About from './pages/About'
import Courses from './pages/Courses'
import CourseDetails from './pages/CourseDetails'
import Dashboard from './pages/Dashboard'
import Profile from './pages/Profile'
import Tutoring from './pages/Tutoring'
import MyCourses from './pages/MyCourses'
import MySessions from './pages/MySessions'
import Contact from './pages/Contact'
import Login from './components/auth/Login'
import Register from './components/auth/Register'

const App = () => {
  return (
    <NotificationProvider>
      <AuthProvider>
        <CourseProvider>
          <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-grow">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/courses" element={<Courses />} />
                <Route path="/courses/:id" element={<CourseDetails />} />
                <h2 className="text-center mt-10 text-3xl">Hello, Law Education!</h2>

                {/* Protected Routes */}
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <Dashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <Profile />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/tutoring"
                  element={
                    <ProtectedRoute>
                      <Tutoring />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-courses"
                  element={
                    <ProtectedRoute>
                      <MyCourses />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-sessions"
                  element={
                    <ProtectedRoute>
                      <MySessions />
                    </ProtectedRoute>
                  }
                />
              </Routes>
            </main>
            <Footer />
          </div>
        </CourseProvider>
      </AuthProvider>
    </NotificationProvider>
  )
}

export default App
