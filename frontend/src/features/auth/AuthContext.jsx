import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { api, TOKEN_KEY } from '../../services/axios'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [player, setPlayer] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY)
    if (!token) {
      setReady(true)
      return
    }
    api.post('/player/sync')
      .then((response) => setPlayer(response.data))
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setReady(true))
  }, [])

  async function accept(data) {
    localStorage.setItem(TOKEN_KEY, data.token)
    const synced = await api.post('/player/sync')
    setPlayer(synced.data)
    return synced.data
  }

  const value = useMemo(() => ({
    player,
    ready,
    setPlayer,
    async login(login, password) {
      const { data } = await api.post('/auth/login', { login, password })
      return accept(data)
    },
    async register(body) {
      const { data } = await api.post('/auth/register', body)
      return accept(data)
    },
    logout() {
      localStorage.removeItem(TOKEN_KEY)
      setPlayer(null)
    },
  }), [player, ready])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
