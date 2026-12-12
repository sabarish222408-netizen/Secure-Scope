import { useState } from 'react'
import {
  ArrowRight,
  Check,
  ClipboardCheck,
  LockKeyhole,
  ScanSearch,
  ShieldCheck,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageIntro } from '../components/PageIntro'

const checklist = [
  'Turn on multi-factor authentication for email and key accounts.',
  'Use a unique password for each important account.',
  'Install operating system and browser security updates.',
  'Review who can access shared files and business accounts.',
  'Confirm backups are available and have been tested.',
]

export function ToolsPage() {
  const [completed, setCompleted] = useState<string[]>([])
  const progress = Math.round((completed.length / checklist.length) * 100)

  function toggleItem(item: string) {
    setCompleted((current) => current.includes(item)
      ? current.filter((entry) => entry !== item)
      : [...current, item])
  }

  return (
    <div className="ss-container ss-page">
      <PageIntro
        eyebrow="SECURITY TOOLS"
        title="Simple tools for safer routines."
        description="Use a privacy-conscious checklist or review a URL’s structure. These tools do not scan networks or contact submitted websites."
      />
      <div className="ss-tool-grid">
        <section className="ss-tool-card ss-checklist-card">
          <div className="ss-tool-card-heading">
            <span className="ss-tool-icon"><ClipboardCheck size={20} /></span>
            <div><p className="ss-eyebrow">PERSONAL CHECKLIST</p><h2>Security basics</h2></div>
          </div>
          <p className="ss-tool-intro">Mark the steps you have completed. Your selections stay in this page and are not sent to a server.</p>
          <div className="ss-checklist-progress">
            <span><strong>{completed.length}</strong> of {checklist.length} complete</span>
            <span>{progress}%</span>
            <div role="progressbar" aria-label="Checklist progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
              <span style={{ width: `${progress}%` }} />
            </div>
          </div>
          <ul className="ss-checklist">
            {checklist.map((item) => {
              const checked = completed.includes(item)
              return (
                <li key={item}>
                  <label>
                    <input type="checkbox" checked={checked} onChange={() => toggleItem(item)} />
                    <span className="ss-custom-check" aria-hidden="true">{checked && <Check size={13} />}</span>
                    <span>{item}</span>
                  </label>
                </li>
              )
            })}
          </ul>
        </section>

        <aside className="ss-tool-side">
          <article className="ss-tool-shortcut">
            <span className="ss-tool-icon"><ScanSearch size={20} /></span>
            <p className="ss-eyebrow">URL PATTERN REVIEW</p>
            <h2>Check a suspicious link</h2>
            <p>Get a preliminary analysis of the URL itself, with no automatic visit to the destination.</p>
            <Link to="/url-checker">Open URL checker <ArrowRight size={14} /></Link>
          </article>
          <article className="ss-tool-privacy">
            <LockKeyhole size={18} />
            <div><strong>Privacy by default</strong><p>Checklist choices are held in page memory. URL history only keeps hostnames during this app visit.</p></div>
          </article>
          <article className="ss-tool-reminder">
            <ShieldCheck size={17} />
            <p>Use approved security processes when reviewing systems you manage. SecureScope does not perform active network testing.</p>
          </article>
        </aside>
      </div>
    </div>
  )
}
