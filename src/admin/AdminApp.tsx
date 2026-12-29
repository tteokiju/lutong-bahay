import { Suspense, lazy, useEffect, useState } from 'react'
import { BarChart3, Boxes, Settings, LogOut, ArrowLeft, ShieldCheck } from 'lucide-react'
import { BrandLogo } from '../components/BrandLogo'
import { AdminGuard } from './AdminGuard'
import { AdminAnalytics } from './AdminAnalytics'
import { AdminSettings } from './AdminSettings'
import './admin.css'

const AdminGallery = lazy(() =>
  import('./AdminGallery').then((m) => ({ default: m.AdminGallery })),
)

type AdminSection = 'analytics' | 'gallery' | 'settings'

function sectionFromPath(pathname: string): AdminSection {
  if (pathname.startsWith('/admin/gallery')) return 'gallery'
  if (pathname.startsWith('/admin/settings')) return 'settings'
  return 'analytics'
}

export default function AdminApp() {
  const [section, setSection] = useState<AdminSection>(() => sectionFromPath(window.location.pathname))

  useEffect(() => {
    const onPop = () => setSection(sectionFromPath(window.location.pathname))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const navigate = (next: AdminSection) => {
    setSection(next)
    const targetPath = next === 'analytics' ? '/admin/analytics' : `/admin/${next}`
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath)
    }
  }

  return (
    <AdminGuard>
      {({ email, signOut }) => (
        <div className="adm-shell">
          <aside className="adm-sidebar">
            <div className="adm-brand">
              <BrandLogo showTagline={false} compact />
              <span className="adm-admin-pill">
                <ShieldCheck size={12} /> Admin
              </span>
            </div>

            <nav className="adm-nav" aria-label="Admin navigation">
              <button
                type="button"
                className={`adm-nav-item ${section === 'analytics' ? 'active' : ''}`}
                onClick={() => navigate('analytics')}
              >
                <BarChart3 size={17} /> Analytics
              </button>
              <button
                type="button"
                className={`adm-nav-item ${section === 'gallery' ? 'active' : ''}`}
                onClick={() => navigate('gallery')}
              >
                <Boxes size={17} /> 3D Asset Gallery
              </button>
              <button
                type="button"
                className={`adm-nav-item ${section === 'settings' ? 'active' : ''}`}
                onClick={() => navigate('settings')}
              >
                <Settings size={17} /> Settings
              </button>
            </nav>

            <div className="adm-side-foot">
              <div className="adm-user-email" title={email}>{email}</div>
              <a href="/" className="adm-nav-item subtle">
                <ArrowLeft size={15} /> Back to Kitchen
              </a>
              <button type="button" className="adm-nav-item subtle" onClick={signOut}>
                <LogOut size={15} /> Sign out
              </button>
            </div>
          </aside>

          <main className="adm-main">
            {section === 'analytics' && <AdminAnalytics />}
            {section === 'gallery' && (
              <Suspense
                fallback={
                  <div className="adm-panel adm-center-pad">
                    <div className="adm-spinner" />
                    <p>Loading private 3D asset viewer…</p>
                  </div>
                }
              >
                <AdminGallery />
              </Suspense>
            )}
            {section === 'settings' && <AdminSettings adminEmail={email} />}
          </main>
        </div>
      )}
    </AdminGuard>
  )
}
