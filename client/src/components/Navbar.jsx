import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <nav className="navbar">
      <Link to="/" className="brand">
        SafeChild
      </Link>
      <div className="nav-links">
        {user?.role === 'PARENT' && <Link to="/parent">My children</Link>}
        {(user?.role === 'STAFF' || user?.role === 'ADMIN') && (
          <>
            <Link to="/staff">Handover</Link>
            <Link to="/reports">Reports</Link>
          </>
        )}
        {user ? (
          <>
            <span className="count">{user.name}</span>
            <button type="button" onClick={handleLogout}>
              Log out
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Log in</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </div>
    </nav>
  )
}