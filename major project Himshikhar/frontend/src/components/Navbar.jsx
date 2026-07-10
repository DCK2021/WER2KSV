import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { FiHome, FiBook, FiUpload, FiBarChart2, FiUsers, FiLayers, FiLogOut, FiMenu, FiX } from 'react-icons/fi'
import { useState } from 'react'

function Navbar() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  const isActive = (path) => location.pathname === path ? 'nav-link active' : 'nav-link'

  const studentLinks = [
    { path: '/dashboard', label: 'Dashboard', icon: <FiHome /> },
    { path: '/assignments', label: 'Assignments', icon: <FiBook /> },
    { path: '/submissions', label: 'My Submissions', icon: <FiUpload /> },
  ]

  const instructorLinks = [
    { path: '/dashboard', label: 'Dashboard', icon: <FiHome /> },
    { path: '/create-assignment', label: 'Create Assignment', icon: <FiBook /> },
    { path: '/create-rubric', label: 'Create Rubric', icon: <FiLayers /> },
    { path: '/view-submissions', label: 'Submissions', icon: <FiUpload /> },
    { path: '/analytics', label: 'Analytics', icon: <FiBarChart2 /> },
  ]

  const adminLinks = [
    { path: '/dashboard', label: 'Dashboard', icon: <FiHome /> },
    { path: '/manage-users', label: 'Users', icon: <FiUsers /> },
    { path: '/manage-courses', label: 'Courses', icon: <FiLayers /> },
    { path: '/view-submissions', label: 'Submissions', icon: <FiUpload /> },
    { path: '/analytics', label: 'Analytics', icon: <FiBarChart2 /> },
  ]

  const links = user?.role === 'admin' ? adminLinks :
                user?.role === 'instructor' ? instructorLinks : studentLinks

  return (
    <nav className="navbar">
      <div className="nav-brand">
        <Link to="/dashboard" className="brand-link">
          <span className="brand-icon">🎓</span>
          <span className="brand-text">HimShikhar</span>
        </Link>
        <button className="mobile-toggle" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <FiX /> : <FiMenu />}
        </button>
      </div>

      <div className={`nav-links ${mobileOpen ? 'open' : ''}`}>
        {links.map(link => (
          <Link
            key={link.path}
            to={link.path}
            className={isActive(link.path)}
            onClick={() => setMobileOpen(false)}
          >
            {link.icon}
            <span>{link.label}</span>
          </Link>
        ))}
      </div>

      <div className={`nav-user ${mobileOpen ? 'open' : ''}`}>
        <div className="user-info">
          <span className="user-avatar">{user?.name?.charAt(0).toUpperCase()}</span>
          <div className="user-details">
            <span className="user-name">{user?.name}</span>
            <span className="user-role">{user?.role}</span>
          </div>
        </div>
        <button className="logout-btn" onClick={logout} title="Logout">
          <FiLogOut />
          <span>Logout</span>
        </button>
      </div>
    </nav>
  )
}

export default Navbar
