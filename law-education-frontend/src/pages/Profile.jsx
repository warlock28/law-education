import React from 'react'
import ProfileForm from '../components/profile/ProfileForm'
import IntakeForm from '../components/profile/IntakeForm'
import Settings from '../components/profile/Settings'

const Profile = () => (
  <div className="max-w-4xl mx-auto p-6 space-y-12">
    <h1 className="text-3xl font-semibold mb-6">Profile</h1>
    <ProfileForm />
    <IntakeForm />
    <Settings />
  </div>
)

export default Profile
