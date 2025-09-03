import { useContext } from 'react'
import { AuthContext } from '../context/AuthContext'

export const useAuth = () => {
  const { user, loginUser, registerUser, logoutUser, loading, error } = useContext(AuthContext)
  return { user, loginUser, registerUser, logoutUser, loading, error }
}

export default useAuth
