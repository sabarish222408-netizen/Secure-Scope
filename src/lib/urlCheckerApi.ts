import { z } from 'zod'

const indicatorSchema = z.object({
  code: z.string(),
  label: z.string(),
  detail: z.string(),
  points: z.number().int().min(0).max(100),
})

const analysisSchema = z.object({
  riskStatus: z.enum(['Low Risk', 'Suspicious', 'High Risk']),
  riskScore: z.number().int().min(0).max(100),
  prediction: z.enum(['phishing', 'legitimate']),
  confidence: z.number().min(0).max(1),
  httpsEnabled: z.boolean(),
  domainInfo: z.object({
    hostname: z.string(),
    port: z.string().nullable(),
  }),
  suspiciousIndicators: z.array(indicatorSchema),
  explanation: z.string(),
  recommendations: z.array(z.string()),
  analysisType: z.literal('machine_learning'),
})

const errorSchema = z.object({ message: z.string().optional() })

export type UrlAnalysis = z.infer<typeof analysisSchema>

export class UrlCheckerApiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UrlCheckerApiError'
  }
}

const apiBaseUrl = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
).replace(/\/$/, '')

export function normalizeAndValidateUrl(input: string): string {
  const trimmed = input.trim()

  if (!trimmed) {
    throw new UrlCheckerApiError('Enter a URL to check.')
  }

  if (trimmed.length > 2048) {
    throw new UrlCheckerApiError('URLs must be 2048 characters or fewer.')
  }

  if ([...trimmed].some((character) => {
    const code = character.charCodeAt(0)
    return code <= 0x20 || code === 0x7f
  })) {
    throw new UrlCheckerApiError('The URL must not contain spaces or control characters.')
  }

  const candidate = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`

  let url: URL

  try {
    url = new URL(candidate)
  } catch {
    throw new UrlCheckerApiError('Enter a valid web URL, such as example.com.')
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new UrlCheckerApiError('Only HTTP and HTTPS URLs can be checked.')
  }

  if (!url.hostname || url.hostname.includes('..')) {
    throw new UrlCheckerApiError('Enter a valid URL with a hostname.')
  }

  return url.href
}

export async function checkUrl(url: string): Promise<UrlAnalysis> {
  let response: Response

  try {
    response = await fetch(`${apiBaseUrl}/url-check`, {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    })
  } catch {
    throw new UrlCheckerApiError(
      'Could not reach the URL analysis API. Check that the backend is running and try again.',
    )
  }

  let payload: unknown

  try {
    payload = await response.json()
  } catch {
    throw new UrlCheckerApiError('The URL analysis API returned an invalid response.')
  }

  if (!response.ok) {
    const parsedError = errorSchema.safeParse(payload)
    throw new UrlCheckerApiError(
      parsedError.success && parsedError.data.message
        ? parsedError.data.message
        : 'The URL analysis request could not be completed.',
    )
  }

  const parsed = analysisSchema.safeParse(payload)

  if (!parsed.success) {
    throw new UrlCheckerApiError(
      'The URL analysis API returned data in an unexpected format.',
    )
  }

  return parsed.data
}
