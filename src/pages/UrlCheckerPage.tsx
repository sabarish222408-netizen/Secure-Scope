import { useState, type FormEvent } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CircleHelp,
  ExternalLink,
  Globe2,
  LoaderCircle,
  LockKeyhole,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { PageIntro } from '../components/PageIntro'
import { useScanHistory } from '../context/ScanHistoryContext'
import {
  checkUrl,
  normalizeAndValidateUrl,
  type UrlAnalysis,
} from '../lib/urlCheckerApi'

function AnalysisResult({ result }: { result: UrlAnalysis }) {
  const tone = result.riskStatus === 'High Risk'
    ? 'high'
    : result.riskStatus === 'Suspicious'
      ? 'medium'
      : 'low'
  const StatusIcon = tone === 'high'
    ? ShieldAlert
    : tone === 'medium'
      ? AlertTriangle
      : ShieldCheck

  return (
    <section className={`ss-result-card ${tone}`} aria-live="polite">
      <div className="ss-result-heading">
        <span className="ss-result-symbol"><StatusIcon size={22} aria-hidden="true" /></span>
        <div>
          <p className="ss-eyebrow">MACHINE LEARNING ESTIMATE</p>
          <h2>{result.riskStatus}</h2>
        </div>
        <div className="ss-score" aria-label={`Risk score ${result.riskScore} out of 100`}>
          <strong>{result.riskScore}</strong><span>/100</span>
        </div>
      </div>
      <div className="ss-score-track" role="progressbar" aria-label="Preliminary risk score" aria-valuemin={0} aria-valuemax={100} aria-valuenow={result.riskScore}>
        <span style={{ width: `${result.riskScore}%` }} />
      </div>
      <p className="ss-result-explanation">{result.explanation}</p>
      <p className="ss-result-explanation">
        Model prediction: <strong>{result.prediction}</strong>
        {' · '}Confidence: <strong>{Math.round(result.confidence * 100)}%</strong>
      </p>

      <div className="ss-result-facts">
        <article>
          <span className="ss-fact-icon"><Globe2 size={17} /></span>
          <div><small>HOSTNAME</small><strong className="ss-domain-value">{result.domainInfo.hostname}</strong></div>
        </article>
        <article>
          <span className="ss-fact-icon"><LockKeyhole size={17} /></span>
          <div><small>HTTPS</small><strong>{result.httpsEnabled ? 'Enabled' : 'Not enabled'}</strong></div>
        </article>
        <article>
          <span className="ss-fact-icon"><ExternalLink size={17} /></span>
          <div><small>PORT</small><strong>{result.domainInfo.port ?? (result.httpsEnabled ? '443 (default)' : '80 (default)')}</strong></div>
        </article>
      </div>

      <div className="ss-result-details">
        <section>
          <div className="ss-subheading"><ScanSearch size={16} /><h3>URL pattern indicators</h3></div>
          {result.suspiciousIndicators.length === 0 ? (
            <p className="ss-no-indicators">
              The model does not provide feature-level indicators. A low score is not a reputation clearance or confirmation that the website is safe.
            </p>
          ) : (
            <ul className="ss-indicator-list">
              {result.suspiciousIndicators.map((indicator) => (
                <li key={indicator.code}>
                  <span><AlertTriangle size={15} /></span>
                  <div><strong>{indicator.label}</strong><p>{indicator.detail}</p></div>
                  <small>+{indicator.points}</small>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <div className="ss-subheading"><Check size={16} /><h3>Recommended next steps</h3></div>
          <ul className="ss-recommendations">
            {result.recommendations.map((recommendation) => (
              <li key={recommendation}><Check size={14} /><span>{recommendation}</span></li>
            ))}
          </ul>
        </section>
      </div>
      <p className="ss-result-caveat">
        <CircleHelp size={15} />
        A low score does not mean a site is definitely safe. SecureScope does not visit the URL or query an external reputation service.
      </p>
    </section>
  )
}

export function UrlCheckerPage() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState<UrlAnalysis | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { addScan } = useScanHistory()

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setResult(null)

    let url: string
    try {
      url = normalizeAndValidateUrl(input)
    } catch (validationError) {
      setError(
        validationError instanceof Error
          ? validationError.message
          : 'Enter a valid HTTP or HTTPS URL.',
      )
      return
    }

    setLoading(true)

    try {
      const analysis = await checkUrl(url)
      setResult(analysis)
      addScan(analysis)
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'The URL could not be checked. Try again.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="ss-container ss-page">
      <PageIntro
        eyebrow="URL SCAM CHECKER"
        title="Review a link before you trust it."
        description="Get a machine-learning estimate from URL text. SecureScope never opens the submitted site or downloads anything."
      />

      <div className="ss-checker-layout">
        <section className="ss-checker-panel">
          <div className="ss-panel-heading">
            <span className="ss-panel-icon"><ScanSearch size={20} /></span>
            <div><h2>Check a URL</h2><p>Paste a web address for a URL-text-only model estimate.</p></div>
          </div>
          <form className="ss-url-form" onSubmit={handleSubmit} noValidate>
            <label htmlFor="url-to-check">Website URL</label>
            <div className={`ss-url-input-wrap${error ? ' has-error' : ''}`}>
              <Globe2 size={18} aria-hidden="true" />
              <input
                id="url-to-check"
                name="url"
                type="text"
                inputMode="url"
                autoComplete="url"
                placeholder="https://example.com"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'url-error url-privacy' : 'url-privacy'}
                maxLength={2048}
              />
            </div>
            {error && <p className="ss-form-error" id="url-error" role="alert">{error}</p>}
            <p className="ss-privacy-hint" id="url-privacy">
              <LockKeyhole size={13} /> We analyze the URL text only. Never include private tokens or personal data in a link.
            </p>
            <button className="ss-button ss-button-primary ss-check-button" type="submit" disabled={loading}>
              {loading ? <LoaderCircle className="spin" size={17} aria-hidden="true" /> : <ScanSearch size={17} aria-hidden="true" />}
              {loading ? 'Reviewing URL…' : 'Check URL'}
              {!loading && <ArrowRight size={16} aria-hidden="true" />}
            </button>
          </form>
          {loading && (
            <p className="ss-loading-note" role="status">
              <span className="ss-loading-pulse" /> Analyzing URL structure locally on the API. The destination is not contacted.
            </p>
          )}
          <div className="ss-safety-note">
            <ShieldCheck size={17} />
            <p><strong>Machine-learning estimate only</strong><br />The model uses URL text only. It does not visit the site or provide external reputation data.</p>
          </div>
        </section>

        <aside className="ss-checker-aside">
          <div className="ss-aside-card">
            <p className="ss-eyebrow">WHAT THIS CHECK DOES</p>
            <h3>Assesses the address—not the website.</h3>
            <ul>
              <li><Check size={14} /> Estimates risk from URL text patterns</li>
              <li><Check size={14} /> Shows the model prediction and confidence</li>
              <li><Check size={14} /> Never contacts the submitted destination</li>
            </ul>
          </div>
          <div className="ss-aside-warning">
            <AlertTriangle size={18} />
            <p><strong>No checker can guarantee safety.</strong> Verify unexpected links through a trusted channel and avoid entering sensitive information when unsure.</p>
          </div>
        </aside>
      </div>

      {result && <AnalysisResult result={result} />}
    </div>
  )
}
