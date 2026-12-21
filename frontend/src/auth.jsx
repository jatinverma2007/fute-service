import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, setUnauthorizedHandler, tokenStore } from './api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)

  const logout = useCallback(() => { tokenStore.clear(); setUser(null) }, [])
  const refresh = useCallback(() => api.me().then(setUser), [])

  useEffect(() => {
    setUnauthorizedHandler(logout)
    if (!tokenStore.get()) { setReady(true); return }
    api.me().then(setUser).catch(logout).finally(() => setReady(true))
  }, [logout])

  const login = async (email, password) => {
    const res = await api.login(email, password)
    tokenStore.set(res.access_token)
    setUser(res.user)
    return res.user
  }

  // UI convenience only. The server enforces every permission independently.
  const can = (action) => {
    const role = user?.role
    return {
      upload: role === 'designer',
      compare: role === 'designer' || role === 'reviewer',
      decide: role === 'reviewer',
      viewPending: role === 'designer' || role === 'reviewer',
      editSettings: role === 'reviewer',
    }[action]
  }

  return <AuthContext.Provider value={{ user, ready, login, logout, refresh, can }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
