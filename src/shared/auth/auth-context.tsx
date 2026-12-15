import * as React from "react"

import {
  USER_KEY,
  clearToken,
  getToken,
  invalidateBootstrapCache,
  login as apiLogin,
  logout as apiLogout,
  me as apiMe,
  register as apiRegister,
  setToken,
} from "@/shared/api/lms-client"
import type { AuthUser, UserRole } from "@/shared/auth/types"

type AuthContextValue = {
  user: AuthUser | null
  isAuthenticated: boolean
  login: (input: {
    email: string
    password: string
    role: UserRole
  }) => Promise<{ ok: true } | { ok: false; message: string }>
  registerApplicant: (input: {
    name: string
    email: string
    password: string
  }) => Promise<
    { ok: true; user: AuthUser } | { ok: false; message: string }
  >
  logout: () => void
}

const AuthContext = React.createContext<AuthContextValue | null>(null)

function readStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY)
    if (!raw) return null
    return JSON.parse(raw) as AuthUser
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AuthUser | null>(() => {
    if (!getToken()) return null
    return readStoredUser()
  })

  const persistUser = React.useCallback((next: AuthUser) => {
    localStorage.setItem(USER_KEY, JSON.stringify(next))
    setUser(next)
  }, [])

  React.useEffect(() => {
    const token = getToken()
    if (!token) {
      setUser(null)
      return
    }

    let cancelled = false
    void apiMe()
      .then(({ user: fresh }) => {
        if (!cancelled) persistUser(fresh)
      })
      .catch(() => {
        if (!cancelled) {
          clearToken()
          localStorage.removeItem(USER_KEY)
          invalidateBootstrapCache()
          setUser(null)
        }
      })

    return () => {
      cancelled = true
    }
  }, [persistUser])

  const registerApplicant = React.useCallback(
    async ({
      name,
      email,
      password,
    }: {
      name: string
      email: string
      password: string
    }) => {
      if (!name.trim() || !email.trim() || !password.trim()) {
        return { ok: false as const, message: "All fields are required." }
      }
      if (password.length < 8) {
        return {
          ok: false as const,
          message: "Password must be at least 8 characters.",
        }
      }

      try {
        const { token, user: created } = await apiRegister({
          name,
          email,
          password,
        })
        setToken(token)
        persistUser(created)
        return { ok: true as const, user: created }
      } catch (err) {
        return {
          ok: false as const,
          message: err instanceof Error ? err.message : "Registration failed.",
        }
      }
    },
    [persistUser]
  )

  const login = React.useCallback(
    async ({
      email,
      password,
      role,
    }: {
      email: string
      password: string
      role: UserRole
    }) => {
      try {
        const { token, user: authed } = await apiLogin({
          email,
          password,
          role,
        })
        setToken(token)
        persistUser(authed)
        return { ok: true as const }
      } catch (err) {
        return {
          ok: false as const,
          message: err instanceof Error ? err.message : "Sign-in failed.",
        }
      }
    },
    [persistUser]
  )

  const logout = React.useCallback(() => {
    void apiLogout()
    clearToken()
    localStorage.removeItem(USER_KEY)
    invalidateBootstrapCache()
    setUser(null)
  }, [])

  const value = React.useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login,
      registerApplicant,
      logout,
    }),
    [user, login, registerApplicant, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = React.useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider")
  }
  return context
}