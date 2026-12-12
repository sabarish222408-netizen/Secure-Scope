import { z } from 'zod'

const userSchema = z.object({
  id: z.string().min(1),
  email: z.email(),
})

const sessionSchema = z.object({
  user: userSchema,
})

const registrationResponseSchema = z.object({
  session: sessionSchema.nullable(),
  message: z.string().max(240).optional(),
})

const messageResponseSchema = z.object({
  message: z.string().max(240).optional(),
})

const errorResponseSchema = z.object({
  message: z.string().max(240).optional(),
})

export type AuthUser = z.infer<typeof userSchema>
export type AuthSession = z.infer<typeof sessionSchema>

export interface Credentials {
  email: string
  password: string
}

export interface RegistrationDetails extends Credentials {
  name: string
}

export class AuthApiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AuthApiError'
  }
}

const apiBaseUrl = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'
).replace(/\/$/, '')

async function requestJson(
  path: string,
  method: 'GET' | 'POST',
  body?: unknown,
): Promise<unknown> {
  let response: Response

  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new AuthApiError(
      'Unable to reach the authentication service. Check the API URL and try again.',
    )
  }

  if (path === '/auth/session' && response.status === 401) {
    return null
  }

  const responseText = await response.text()
  let payload: unknown

  if (responseText) {
    try {
      payload = JSON.parse(responseText) as unknown
    } catch {
      throw new AuthApiError(
        'The authentication service returned an invalid response.',
      )
    }
  }

  if (!response.ok) {
    const parsedError = errorResponseSchema.safeParse(payload)
    throw new AuthApiError(
      parsedError.success && parsedError.data.message
        ? parsedError.data.message
        : 'The authentication request could not be completed.',
    )
  }

  return payload
}

function parseResponse<T>(
  schema: z.ZodType<T>,
  payload: unknown,
): T {
  const result = schema.safeParse(payload)

  if (!result.success) {
    throw new AuthApiError(
      'The authentication service returned data in an unexpected format.',
    )
  }

  return result.data
}

export const authApi = {
  async getSession(): Promise<AuthSession | null> {
    const payload = await requestJson('/auth/session', 'GET')

    if (payload === null) {
      return null
    }

    return parseResponse(sessionSchema, payload)
  },

  async login(credentials: Credentials): Promise<AuthSession> {
    const payload = await requestJson('/auth/login', 'POST', credentials)
    return parseResponse(sessionSchema, payload)
  },

  async register(details: RegistrationDetails): Promise<{
    session: AuthSession | null
    message?: string
  }> {
    const payload = await requestJson('/auth/register', 'POST', details)
    return parseResponse(registrationResponseSchema, payload)
  },

  async requestPasswordReset(email: string): Promise<string | undefined> {
    const payload = await requestJson('/auth/forgot-password', 'POST', { email })
    return parseResponse(messageResponseSchema, payload).message
  },

  async logout(): Promise<void> {
    await requestJson('/auth/logout', 'POST')
  },
}
