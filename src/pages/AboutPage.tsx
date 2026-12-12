import {
  Eye,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { PageIntro } from '../components/PageIntro'

const principles = [
  {
    icon: Eye,
    title: 'Transparent signals',
    text: 'Every URL finding is tied to a visible pattern. We do not present heuristic output as a verified reputation result.',
  },
  {
    icon: LockKeyhole,
    title: 'Respectful by design',
    text: 'Submitted URLs are parsed as text only. SecureScope does not visit them, follow redirects, or download content.',
  },
  {
    icon: Sparkles,
    title: 'Practical guidance',
    text: 'Recommendations help people decide what to verify next without overstating what a simple check can establish.',
  },
]

export function AboutPage() {
  return (
    <div className="ss-container ss-page">
      <PageIntro
        eyebrow="ABOUT SECURESCOPE"
        title="Cybersecurity clarity, built around people."
        description="SecureScope is a defensive learning and awareness workspace that makes everyday online safety easier to understand."
      />
      <section className="ss-about-intro">
        <span className="ss-about-emblem"><ShieldCheck size={27} /></span>
        <div>
          <p className="ss-eyebrow">OUR PURPOSE</p>
          <h2>Help people make safer, better-informed decisions online.</h2>
          <p>We bring a few useful starting points together: inspect the structure of a URL, learn practical protective habits, and track simple checklist progress. This is an educational aid—not a substitute for professional security review or trusted threat intelligence.</p>
        </div>
      </section>
      <section className="ss-about-principles">
        <div className="ss-section-title-row"><div><p className="ss-eyebrow">OUR PRINCIPLES</p><h2>Honest about what a tool can do.</h2></div></div>
        <div className="ss-about-grid">
          {principles.map(({ icon: Icon, title, text }) => (
            <article key={title}>
              <span><Icon size={19} /></span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
      <p className="ss-about-disclaimer"><strong>Important:</strong> A low URL risk score does not prove a site is safe. Confirm unexpected requests through a separate trusted channel.</p>
    </div>
  )
}
