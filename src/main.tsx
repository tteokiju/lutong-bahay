import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/app.css'
import App from './App.tsx'

// Strictly lazy-load the private admin console only when visiting /admin/*
// so regular players never download admin dashboard, analytics, or 3D gallery code.
const isAdminRoute = /^\/admin(?:\/|$)/.test(window.location.pathname)
const AdminApp = isAdminRoute ? lazy(() => import('./admin/AdminApp.tsx')) : null

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {AdminApp ? (
      <Suspense fallback={null}>
        <AdminApp />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)
