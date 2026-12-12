import {
  ArrowRight,
  BookOpenText,
  KeyRound,
  MailWarning,
  ShieldCheck,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageIntro } from '../components/PageIntro'

const learningTopics = [
  {
    icon: MailWarning,
    level: 'PHISHING AWARENESS',
    title: 'Pause before you click',
    description: 'Recognize urgency, unexpected attachments, mismatched sender addresses, and links that do not match the message.',
    steps: ['Check the full sender address, not just the display name.', 'Reach a service using a saved bookmark or its official app.', 'Report suspicious messages using your organization’s approved process.'],
  },
  {
    icon: KeyRound,
    level: 'ACCOUNT PROTECTION',
    title: 'Make account takeovers harder',
    description: 'Protect important accounts with unique credentials and a second verification factor.',
    steps: ['Use a reputable password manager to create unique passwords.', 'Turn on multi-factor authentication, preferably a passkey or security key.', 'Review account recovery options and active sessions.'],
  },
  {
    icon: ShieldCheck,
    level: 'SAFER BROWSING',
    title: 'Verify the destination',
    description: 'Take a moment to inspect where a link leads before trusting a request to sign in or pay.',
    steps: ['Read the hostname carefully, including its ending.', 'Be cautious of look-alike characters and unexpected redirects.', 'Do not treat HTTPS as proof that a business or page is trustworthy.'],
  },
]

export function LearningPage() {
  return (
    <div className="ss-container ss-page">
      <PageIntro
        eyebrow="CYBERSECURITY LEARNING"
        title="Small habits make a real difference."
        description="Straightforward guidance for common online risks—focused on practical actions, not fear."
      />
      <div className="ss-learning-callout">
        <span><BookOpenText size={20} /></span>
        <p><strong>Start with what feels useful today.</strong> These short guides are educational and do not replace your organization’s security policies.</p>
      </div>
      <div className="ss-learning-grid">
        {learningTopics.map(({ icon: Icon, level, title, description, steps }) => (
          <article className="ss-learning-card" key={title}>
            <span className="ss-learning-icon"><Icon size={20} /></span>
            <p className="ss-eyebrow">{level}</p>
            <h2>{title}</h2>
            <p className="ss-learning-description">{description}</p>
            <ul>{steps.map((step) => <li key={step}>{step}</li>)}</ul>
          </article>
        ))}
      </div>
      <div className="ss-learning-next">
        <div><h2>Want to practice checking a link?</h2><p>Review URL patterns without opening the submitted website.</p></div>
        <Link className="ss-button ss-button-primary" to="/url-checker">Open URL checker <ArrowRight size={15} /></Link>
      </div>
    </div>
  )
}
