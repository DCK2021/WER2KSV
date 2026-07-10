import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import API from '../../api/axios'
import Loading from '../../components/Loading'
import { FiBook, FiUpload, FiCheckCircle, FiClock, FiBarChart2, FiPlus, FiUsers } from 'react-icons/fi'
import '../../styles/dashboard.css'

function InstructorDashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [recentSubmissions, setRecentSubmissions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [analyticsRes, subRes] = await Promise.all([
        API.get('/analytics'),
        API.get('/submissions')
      ])
      setStats(analyticsRes.data.analytics?.overview || {})
      setRecentSubmissions((subRes.data.submissions || []).slice(0, 8))
    } catch (err) {
      console.error('Failed to load dashboard:', err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <Loading message="Loading instructor dashboard..." />

  const statCards = [
    { label: 'Total Submissions', value: stats?.total_submissions || 0, icon: <FiUpload />, color: '#6c63ff' },
    { label: 'Average Score', value: stats?.average_score || 0, icon: <FiBarChart2 />, color: '#00d4ff' },
    { label: 'Approval Rate', value: `${stats?.approval_rate || 0}%`, icon: <FiCheckCircle />, color: '#00e676' },
    { label: 'Total Students', value: stats?.total_students || 0, icon: <FiUsers />, color: '#ffab00' },
  ]

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Instructor <span className="gradient-text">Dashboard</span></h1>
          <p className="dashboard-subtitle">Welcome, {user?.name}</p>
        </div>
        <div className="header-actions">
          <Link to="/create-assignment" className="btn btn-primary"><FiPlus /> New Assignment</Link>
          <Link to="/analytics" className="btn btn-outline"><FiBarChart2 /> Analytics</Link>
        </div>
      </div>

      <div className="stats-grid">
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
          <h2><FiClock /> Recent Submissions</h2>
          <Link to="/view-submissions" className="view-all">View All</Link>
        </div>
        {recentSubmissions.length === 0 ? (
          <p className="empty-state">No submissions received yet.</p>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Assignment</th>
                  <th>File</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {recentSubmissions.map(sub => (
                  <tr key={sub.id}>
                    <td>{sub.student_name}</td>
                    <td>{sub.assignment_title || `#${sub.assignment_id}`}</td>
                    <td className="text-muted">{sub.filename}</td>
                    <td><span className={`status-badge status-${sub.status}`}>{sub.status}</span></td>
                    <td>{new Date(sub.submission_date).toLocaleDateString()}</td>
                    <td>
                      <Link to={`/review-feedback/${sub.id}`} className="btn btn-sm btn-outline">
                        Review
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default InstructorDashboard
