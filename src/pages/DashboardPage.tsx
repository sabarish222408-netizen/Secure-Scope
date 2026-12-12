import {
  Activity,
  ArrowRight,
  BookOpenText,
  Clock3,
  ScanSearch,
  ShieldCheck,
  Wrench,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageIntro } from '../components/PageIntro'
import { useAuth } from '../auth/AuthContext'
import { useScanHistory } from '../context/ScanHistoryContext'

const dashboardCards = [
  {
    icon: ScanSearch,
    title: 'URL Scam Checker',
    description: 'Get a URL-text-only machine-learning estimate. No site is contacted.',
    to: '/url-checker',
    action: 'Check a URL',
    tone: 'cyan',
  },
  {
    icon: BookOpenText,
    title: 'Cybersecurity Learning',
    description: 'Explore concise guidance on phishing, accounts, and safer browsing.',
    to: '/learning',
    action: 'Start learning',
    tone: 'violet',
  },
  {
    icon: Wrench,
    title: 'Security Tools',
    description: 'Use practical, privacy-conscious checklists for everyday security.',
    to: '/tools',
    action: 'Open tools',
    tone: 'green',
  },
]

function formatTime(date: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(date))
}

export function DashboardPage() {
  const { user } = useAuth()
  const { scans } = useScanHistory()
  const highRiskScans = scans.filter((scan) => scan.riskStatus === 'High Risk').length

  return (
    <div className="ss-container ss-page">
      <PageIntro
        eyebrow="EXPLORE DASHBOARD"
        title={`Welcome${user?.email ? `, ${user.email}` : ' to SecureScope'}`}
        description="A clear starting point for checking a URL, learning a security habit, or reviewing your recent activity."
        action={
          <Link className="ss-button ss-button-primary" to="/url-checker">
            Check a URL <ArrowRight size={16} aria-hidden="true" />
          </Link>
        }
      />

      <section className="ss-overview-grid" aria-label="Session security overview">
        <article className="ss-overview-card">
          <span className="ss-overview-icon"><Activity size={18} /></span>
          <div><p>Checks this session</p><strong>{scans.length}</strong></div>
        </article>
        <article className="ss-overview-card">
          <span className="ss-overview-icon ss-icon-amber"><ShieldCheck size={18} /></span>
          <div><p>High-risk indicators</p><strong>{highRiskScans}</strong></div>
        </article>
        <article className="ss-overview-note">
          <span className="ss-status-dot" />
          <div>
            <strong>Preliminary assessments only</strong>
            <p>URL checks are model estimates, not reputation data or safety guarantees.</p>
          </div>
        </article>
      </section>

      <section className="ss-dashboard-section">
        <div className="ss-section-title-row">
          <div><p className="ss-eyebrow">YOUR WORKSPACE</p><h2>Choose where to begin</h2></div>
        </div>
        <div className="ss-dashboard-cards">
          {dashboardCards.map(({ icon: Icon, title, description, to, action, tone }) => (
            <Link className="ss-dashboard-card" to={to} key={title}>
              <span className={`ss-dashboard-icon ${tone}`}><Icon size={21} aria-hidden="true" /></span>
              <span className="ss-card-arrow"><ArrowRight size={17} aria-hidden="true" /></span>
              <h3>{title}</h3>
              <p>{description}</p>
              <span className="ss-card-action">{action}<ArrowRight size={14} /></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="ss-history-section">
        <div className="ss-section-title-row">
          <div><p className="ss-eyebrow">RECENT ACTIVITY</p><h2>Recent URL checks</h2></div>
          {scans.length > 0 && <span className="ss-history-count">{scans.length} in this session</span>}
        </div>
        {scans.length === 0 ? (
          <div className="ss-empty-state">
            <span className="ss-empty-icon"><Clock3 size={20} /></span>
            <div>
              <strong>No URL checks yet</strong>
              <p>Results you run during this visit will appear here. Only hostnames and scores are shown.</p>
            </div>
            <Link to="/url-checker">Run your first check <ArrowRight size={14} /></Link>
          </div>
        ) : (
          <div className="ss-history-list">
            {scans.map((scan) => (
              <article className="ss-history-row" key={scan.id}>
                <span className={`ss-risk-dot ${scan.riskStatus === 'High Risk' ? 'high' : scan.riskStatus === 'Suspicious' ? 'medium' : 'low'}`} />
                <div className="ss-history-domain"><strong>{scan.hostname}</strong><small>{formatTime(scan.checkedAt)}</small></div>
                <span className={`ss-risk-badge ${scan.riskStatus === 'High Risk' ? 'high' : scan.riskStatus === 'Suspicious' ? 'medium' : 'low'}`}>
                  {scan.riskStatus}
                </span>
                <span className="ss-history-score">{scan.riskScore}<small>/100</small></span>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
