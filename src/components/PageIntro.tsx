import type { ReactNode } from 'react'

export function PageIntro({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <header className="ss-page-intro">
      <p className="ss-eyebrow">{eyebrow}</p>
      <div className="ss-intro-row">
        <div>
          <h1>{title}</h1>
          <p className="ss-intro-description">{description}</p>
        </div>
        {action}
      </div>
    </header>
  )
}
