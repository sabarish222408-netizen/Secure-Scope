import { createContext, useContext } from 'react'
import type { AuthUser, Credentials, RegistrationDetails } from './authApi'

export type AuthStatus =
  | 'loading'
  | 'authenticated'
  | 'unauthenticated'
  | 'unavailable'

export interface AuthContextValue {
  user: AuthUser | null
  status: AuthStatus
  serviceError: string | null
  refreshSession: () => Promise<void>
  login: (credentials: Credentials) => Promise<void>
  register: (details: RegistrationDetails) => Promise<{
    message?: string
    authenticated: boolean
  }>
  requestPasswordReset: (email: string) => Promise<string | undefined>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.')
  }

  return context
}
