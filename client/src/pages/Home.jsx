import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function Home() {
  const { user } = useAuth()

  if (user?.role === 'PARENT') return <Navigate to="/parent" replace />
  if (user) return <Navigate to="/staff" replace />

  return (
    <div className="container">
      <div className="hero">
        <h1>Know exactly who collects your child</h1>
        <p>
          SafeChild lets parents approve who may collect their child, then
          issues a one-time code that daycare staff verify at pickup. Every
          handover is logged.
        </p>
        <div className="hero-actions">
          <Link to="/register" className="btn">
            Parent sign up
          </Link>
          <Link to="/login" className="btn secondary">
            Log in
          </Link>
        </div>
      </div>
    </div>
  )
}