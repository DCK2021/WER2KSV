import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import API from '../../api/axios'
import Loading from '../../components/Loading'
import { FiUsers, FiBook, FiLayers, FiUpload, FiMessageSquare, FiShield, FiActivity } from 'react-icons/fi'
import '../../styles/dashboard.css'

function AdminDashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [statsRes, logsRes] = await Promise.all([
        API.get('/admin/stats'),
        API.get('/admin/logs')
      ])
      setStats(statsRes.data.stats)
      setLogs(logsRes.data.logs?.slice(0, 10) || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <Loading message="Loading admin dashboard..." />

  const statCards = [
    { label: 'Total Users', value: stats?.total_users || 0, icon: <FiUsers />, color: '#6c63ff', link: '/manage-users' },
    { label: 'Students', value: stats?.total_students || 0, icon: <FiUsers />, color: '#00d4ff' },
    { label: 'Instructors', value: stats?.total_instructors || 0, icon: <FiShield />, color: '#00e676' },
    { label: 'Courses', value: stats?.total_courses || 0, icon: <FiBook />, color: '#ffab00', link: '/manage-courses' },
    { label: 'Assignments', value: stats?.total_assignments || 0, icon: <FiLayers />, color: '#e040fb' },
    { label: 'Submissions', value: stats?.total_submissions || 0, icon: <FiUpload />, color: '#40c4ff' },
    { label: 'Feedback', value: stats?.total_feedback || 0, icon: <FiMessageSquare />, color: '#ff5252' },
    { label: 'Admins', value: stats?.total_admins || 0, icon: <FiShield />, color: '#69f0ae' },
  ]

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Admin <span className="gradient-text">Dashboard</span></h1>
          <p className="dashboard-subtitle">System overview · {user?.name}</p>
        </div>
        <div className="header-actions">
          <Link to="/manage-users" className="btn btn-primary"><FiUsers /> Manage Users</Link>
          <Link to="/manage-courses" className="btn btn-outline"><FiBook /> Courses</Link>
        </div>
      </div>

      <div className="stats-grid stats-grid-4">
        {statCards.map((stat, i) => (
          <div className="stat-card" key={i} style={{ '--accent': stat.color }}>
            <div className="stat-icon">{stat.icon}</div>
            <div className="stat-info">
              <span className="stat-value">{stat.value}</span>
              <span className="stat-label">{stat.label}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="dashboard-section">
        <div className="section-header">
          <h2><FiActivity /> Activity Log</h2>
        </div>
        <div className="card-list">
          {logs.length === 0 ? (
            <p className="empty-state">No recent activity.</p>
          ) : logs.map((log, i) => (
            <div className="list-card" key={i}>
              <div className="list-card-info">
                <span className={`log-type log-${log.type}`}>{log.type}</span>
                <span className="log-message">{log.message}</span>
              </div>
              <span className="card-meta">
                {log.timestamp ? new Date(log.timestamp).toLocaleString() : ''}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard
