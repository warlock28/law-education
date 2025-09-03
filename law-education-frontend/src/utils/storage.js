const TOKEN_KEY = 'lawedu_token'

export const saveToken = (token) => {
  localStorage.setItem(TOKEN_KEY, token)
}

export const getToken = () => {
  return localStorage.getItem(TOKEN_KEY)
}

export const removeToken = () => {
  localStorage.removeItem(TOKEN_KEY)
}

export const saveUser = (user) => {
  localStorage.setItem('lawedu_user', JSON.stringify(user))
}

export const getUser = () => {
  const u = localStorage.getItem('lawedu_user')
  return u ? JSON.parse(u) : null
}

export const removeUser = () => {
  localStorage.removeItem('lawedu_user')
}
