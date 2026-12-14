import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Skeleton } from './components/ui/Feedback'
import Home from './pages/Home'

const AdminApp = lazy(() => import('./pages/admin/AdminApp'))

function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-6 text-center">
      <div>
        <p className="font-display text-8xl text-gradient">404</p>
        <p className="mt-2 text-muted">This page does not exist.</p>
        <a href="/" className="btn btn-primary mt-6">Back to portfolio</a>
      </div>
    </main>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route
        path="/admin/*"
        element={
          <Suspense fallback={<div className="p-10"><Skeleton className="h-64" /></div>}>
            <AdminApp />
          </Suspense>
        }
      />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
