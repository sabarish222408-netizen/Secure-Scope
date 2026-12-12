import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  AuthContext,
  type AuthStatus,
} from './AuthContext'
import {
  authApi,
  type AuthSession,
  type AuthUser,
  type Credentials,
  type RegistrationDetails,
} from './authApi'

function messageFromError(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'An unexpected authentication error occurred.'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [serviceError, setServiceError] = useState<string | null>(null)

  const fetchSession = useCallback(async (): Promise<{
    session: AuthSession | null
    error: string | null
  }> => {
    try {
      return { session: await authApi.getSession(), error: null }
    } catch (error) {
      return { session: null, error: messageFromError(error) }
    }
  }, [])

  const refreshSession = useCallback(async () => {
    setStatus('loading')
    setServiceError(null)
    const result = await fetchSession()
    setUser(result.session?.user ?? null)
    setServiceError(result.error)
    setStatus(
      result.error
        ? 'unavailable'
        : result.session
          ? 'authenticated'
          : 'unauthenticated',
    )
  }, [fetchSession])

  useEffect(() => {
    let active = true

    void fetchSession().then((result) => {
      if (!active) {
        return
      }

      setUser(result.session?.user ?? null)
      setServiceError(result.error)
      setStatus(
        result.error
          ? 'unavailable'
          : result.session
            ? 'authenticated'
            : 'unauthenticated',
      )
    })

    return () => {
      active = false
    }
  }, [fetchSession])

  const login = useCallback(async (credentials: Credentials) => {
    setServiceError(null)
    const session = await authApi.login(credentials)
    setUser(session.user)
    setStatus('authenticated')
  }, [])

  const register = useCallback(async (details: RegistrationDetails) => {
    setServiceError(null)
    const result = await authApi.register(details)
    setUser(result.session?.user ?? null)
    setStatus(result.session ? 'authenticated' : 'unauthenticated')
    return {
      message: result.message,
      authenticated: Boolean(result.session),
    }
  }, [])

  const requestPasswordReset = useCallback((email: string) => {
    return authApi.requestPasswordReset(email)
  }, [])

  const logout = useCallback(async () => {
    await authApi.logout()
    setUser(null)
    setStatus('unauthenticated')
  }, [])

  const value = useMemo(
    () => ({
      user,
      status,
      serviceError,
      refreshSession,
      login,
      register,
      requestPasswordReset,
      logout,
    }),
    [
      user,
      status,
      serviceError,
      refreshSession,
      login,
      register,
      requestPasswordReset,
      logout,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
