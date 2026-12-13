'use client'

import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { usePathname } from 'next/navigation'

const UserContext = createContext(null)
const AUTH_BOOTSTRAP_KEY = 'cb-auth-bootstrap'
const AUTH_BOOTSTRAP_TTL_MS = 30000

export function saveAuthBootstrap(userData, familyNameData) {
  if (typeof window === 'undefined' || !userData) return
  try {
    sessionStorage.setItem(
      AUTH_BOOTSTRAP_KEY,
      JSON.stringify({
        user: userData,
        familyName: familyNameData || 'Cash Book',
        ts: Date.now(),
      })
    )
  } catch {}
}

export function clearAuthBootstrap() {
  if (typeof window === 'undefined') return
  try {
    sessionStorage.removeItem(AUTH_BOOTSTRAP_KEY)
  } catch {}
}

function consumeAuthBootstrap() {
  if (typeof window === 'undefined') return null
  try {
    const raw = sessionStorage.getItem(AUTH_BOOTSTRAP_KEY)
    if (!raw) return null
    sessionStorage.removeItem(AUTH_BOOTSTRAP_KEY)
    const parsed = JSON.parse(raw)
    if (!parsed?.user || !parsed?.ts) return null
    if (Date.now() - parsed.ts > AUTH_BOOTSTRAP_TTL_MS) return null
    return parsed
  } catch {
    return null
  }
}

export const useUser = () => {
  return useContext(UserContext)
}

export function UserProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [familyName, setFamilyName] = useState('Cash Book')
  const pathname = usePathname()

  const fetchUser = useCallback(async ({ silent = false } = {}) => {
    // Jika sedang di halaman login, tidak perlu memanggil /api/auth/me agar halaman login ringan & cepat
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/login')) {
      setLoading(false)
      return
    }

    try {
      const res = await fetch('/api/auth/me', {
        credentials: 'same-origin',
        cache: 'no-store',
      })
      if (res.ok) {
        const data = await res.json()
        setUser(data.user)
        if (data.familyName) {
          setFamilyName(data.familyName)
        }
      } else if (res.status === 401) {
        clearAuthBootstrap()
        if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
          window.location.replace('/login')
          return
        }
      }
    } catch {
      // Hindari redirect paksa ke /login saat gangguan jaringan sementara agar tidak memicu loop
    } finally {
      if (!silent) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    if (!pathname) return

    if (pathname.startsWith('/login')) {
      setLoading(false)
      return
    }

    if (!user) {
      const bootstrap = consumeAuthBootstrap()
      if (bootstrap?.user) {
        setUser(bootstrap.user)
        if (bootstrap.familyName) {
          setFamilyName(bootstrap.familyName)
        }
        setLoading(false)
        // Revalidasi sesi secara diam-diam di background tanpa menahan tampilan dashboard
        fetchUser({ silent: true })
        return
      }
      fetchUser()
    }
  }, [pathname, user, fetchUser])

  const loginSuccess = useCallback((userData, familyNameData) => {
    setUser(userData)
    if (familyNameData) {
      setFamilyName(familyNameData)
    }
    setLoading(false)
  }, [])

  return (
    <UserContext.Provider value={{ user, setUser, loading, familyName, setFamilyName, loginSuccess }}>
      {children}
    </UserContext.Provider>
  )
}
