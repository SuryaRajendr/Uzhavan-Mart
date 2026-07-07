import { useEffect, useState } from 'react'
import { CustomerProfile } from '../types/auth'
import { authApi } from '../services/api'

const ACCESS_TOKEN_KEY = 'uzhavan_mart_token'

export function useAuth() {
  const [profile, setProfile] = useState<CustomerProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY)
    if (!token) {
      setLoading(false)
      return
    }

    authApi.profile(token)
      .then((data) => setProfile(data))
      .catch(() => localStorage.removeItem(ACCESS_TOKEN_KEY))
      .finally(() => setLoading(false))
  }, [])

  const login = (token: string) => {
    localStorage.setItem(ACCESS_TOKEN_KEY, token)
    return authApi.profile(token).then((data) => {
      setProfile(data)
      return data
    })
  }

  const logout = () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY)
    setProfile(null)
  }

  return { profile, loading, login, logout }
}
