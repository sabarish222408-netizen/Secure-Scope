import { useState, type ReactNode } from 'react'
import {
  ArrowUpRight,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'

const navItems = [
  { to: '/', label: 'Home', end: true },
  { to: '/dashboard', label: 'Explore' },
  { to: '/url-checker', label: 'URL checker' },
  { to: '/learning', label: 'Learning' },
  { to: '/tools', label: 'Tools' },
  { to: '/about', label: 'About' },
]

const currentYear = new Date().getFullYear()

export function SiteLayout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false)

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <div className="ss-site">
      <a className="ss-skip-link" href="#main-content">Skip to content</a>
      <header className="ss-header">
        <div className="ss-header-inner">
          <Link className="ss-brand" to="/" onClick={closeMenu}>
            <span className="ss-brand-mark"><ShieldCheck size={19} aria-hidden="true" /></span>
            <span>Secure<span>Scope</span></span>
          </Link>

          <button
            className="ss-menu-toggle"
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="ss-primary-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <nav
            className={`ss-navigation${menuOpen ? ' is-open' : ''}`}
            id="ss-primary-navigation"
            aria-label="Main navigation"
          >
            <div className="ss-nav-links">
              {navItems.map(({ to, label, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={closeMenu}
                  className={({ isActive }) => isActive ? 'is-active' : undefined}
                >
                  {label}
                </NavLink>
              ))}
            </div>
            <div className="ss-nav-actions">
              <Link className="ss-login-link" to="/login" onClick={closeMenu}>Sign in</Link>
              <Link className="ss-nav-cta" to="/register" onClick={closeMenu}>
                Create account <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </nav>
        </div>
      </header>

      <main id="main-content">{children}</main>

      <footer className="ss-footer">
        <div className="ss-footer-inner">
          <div className="ss-footer-brand">
            <Link className="ss-brand" to="/">
              <span className="ss-brand-mark"><ShieldCheck size={18} aria-hidden="true" /></span>
              <span>Secure<span>Scope</span></span>
            </Link>
            <p>Practical cybersecurity clarity for everyone.</p>
          </div>
          <p className="ss-footer-disclaimer">
            URL results are preliminary indicators, not a guarantee of safety.
          </p>
          <span className="ss-copyright">© {currentYear} SecureScope</span>
        </div>
      </footer>
    </div>
  )
}
