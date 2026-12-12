import {
  ArrowRight,
  BookOpenText,
  Check,
  LockKeyhole,
  ScanSearch,
  ShieldCheck,
  Wrench,
} from 'lucide-react'
import { Link } from 'react-router-dom'

const platformFeatures = [
  {
    icon: ScanSearch,
    title: 'Review a URL',
    description: 'Spot URL patterns worth a closer look with a transparent preliminary assessment.',
    to: '/url-checker',
    label: 'Open URL checker',
  },
  {
    icon: BookOpenText,
    title: 'Build safer habits',
    description: 'Learn practical steps for recognizing phishing and protecting your accounts.',
    to: '/learning',
    label: 'Explore learning',
  },
  {
    icon: Wrench,
    title: 'Use security tools',
    description: 'Work through a useful security checklist without scanning or probing websites.',
    to: '/tools',
    label: 'Browse tools',
  },
]

export function HomePage() {
  return (
    <>
      <section className="ss-home-hero">
        <div className="ss-home-hero-grid" aria-hidden="true" />
        <div className="ss-container ss-home-hero-inner">
          <div className="ss-home-copy">
            <p className="ss-eyebrow"><span className="ss-live-dot" /> DEFENSIVE SECURITY, MADE CLEAR</p>
            <h1>See the risk.<br /><span>Choose your next step.</span></h1>
            <p className="ss-home-lead">
              SecureScope brings practical URL checks, approachable security learning,
              and clear next steps into one calm, focused workspace.
            </p>
            <div className="ss-home-actions">
              <Link className="ss-button ss-button-primary" to="/dashboard">
                Start Exploring <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link className="ss-button ss-button-secondary" to="/about">
                How SecureScope works
              </Link>
            </div>
            <p className="ss-home-promise">
              <LockKeyhole size={15} aria-hidden="true" />
              URL analysis is preliminary. Submitted sites are never opened.
            </p>
          </div>

          <div className="ss-hero-visual" aria-label="Illustration of the SecureScope security workspace">
            <div className="ss-visual-orbit ss-orbit-one" />
            <div className="ss-visual-orbit ss-orbit-two" />
            <div className="ss-visual-core">
              <div className="ss-visual-topline">
                <span><i /> SECURESCOPE / OVERVIEW</span>
                <span className="ss-visual-status"><i /> READY</span>
              </div>
              <div className="ss-visual-center">
                <span className="ss-visual-shield"><ShieldCheck size={42} strokeWidth={1.5} /></span>
                <span className="ss-visual-caption">YOUR SECURITY, IN FOCUS</span>
                <strong>Clarity over noise.</strong>
                <p>Practical signals. Safer decisions.</p>
              </div>
              <div className="ss-visual-footer">
                <span><ScanSearch size={14} /> URL patterns</span>
                <span><BookOpenText size={14} /> Learning</span>
                <span><Wrench size={14} /> Tools</span>
              </div>
            </div>
            <div className="ss-visual-float ss-float-top">
              <span className="ss-float-icon"><ScanSearch size={16} /></span>
              <span><strong>Pattern review</strong><small>Without visiting the site</small></span>
            </div>
            <div className="ss-visual-float ss-float-bottom">
              <Check size={15} /><span>Designed for safer decisions</span>
            </div>
          </div>
        </div>
      </section>

      <section className="ss-trust-row">
        <div className="ss-container ss-trust-inner">
          <span>BUILT AROUND PRACTICAL DEFENSE</span>
          <p><Check size={15} /> Transparent by design</p>
          <p><Check size={15} /> No automatic site visits</p>
          <p><Check size={15} /> Clear next steps</p>
        </div>
      </section>

      <section className="ss-section ss-feature-section">
        <div className="ss-container">
          <div className="ss-section-heading">
            <p className="ss-eyebrow">YOUR SECURITY STARTING POINT</p>
            <h2>Useful tools. <span>No unnecessary noise.</span></h2>
            <p>Start with one small action and build confidence as you go.</p>
          </div>
          <div className="ss-feature-grid">
            {platformFeatures.map(({ icon: Icon, title, description, to, label }) => (
              <article className="ss-feature-card" key={title}>
                <span className="ss-feature-icon"><Icon size={20} aria-hidden="true" /></span>
                <h3>{title}</h3>
                <p>{description}</p>
                <Link to={to}>{label}<ArrowRight size={15} aria-hidden="true" /></Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="ss-why-section">
        <div className="ss-container ss-why-grid">
          <div>
            <p className="ss-eyebrow">WHY SECURESCOPE</p>
            <h2>Security should feel understandable, not overwhelming.</h2>
            <p>
              Clear language and honest limits help people make better choices.
              SecureScope focuses on education and lightweight checks—not intrusive
              testing or unsupported claims.
            </p>
            <Link className="ss-text-link" to="/about">
              Learn about our approach <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <div className="ss-principle-list">
            <article><span>01</span><div><strong>Explain the signal</strong><p>See what contributed to an assessment and why.</p></div></article>
            <article><span>02</span><div><strong>Respect the boundary</strong><p>Submitted URLs are analyzed as text, never visited.</p></div></article>
            <article><span>03</span><div><strong>Keep the next step practical</strong><p>Use recommendations as a starting point for verification.</p></div></article>
          </div>
        </div>
      </section>
    </>
  )
}
