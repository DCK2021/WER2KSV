import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import API from '../../api/axios'
import Loading from '../../components/Loading'
import { FiBook, FiUpload, FiCheckCircle, FiClock, FiTrendingUp } from 'react-icons/fi'
import '../../styles/dashboard.css'

function StudentDashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState({ assignments: 0, submissions: 0, graded: 0, pending: 0 })
  const [recentSubmissions, setRecentSubmissions] = useState([])
  const [assignments, setAssignments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [assignRes, subRes] = await Promise.all([
        API.get('/assignments'),
        API.get('/submissions')
      ])

      const allAssignments = assignRes.data.assignments || []
      const allSubmissions = subRes.data.submissions || []

      setAssignments(allAssignments.slice(0, 5))
      setRecentSubmissions(allSubmissions.slice(0, 5))

      setStats({
        assignments: allAssignments.length,
        submissions: allSubmissions.length,
        graded: allSubmissions.filter(s => s.status === 'graded').length,
        pending: allSubmissions.filter(s => s.status === 'submitted').length
      })
    } catch (err) {
      console.error('Failed to load dashboard data:', err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <Loading message="Loading dashboard..." />

  const statCards = [
    { label: 'Total Assignments', value: stats.assignments, icon: <FiBook />, color: '#6c63ff' },
    { label: 'Submissions', value: stats.submissions, icon: <FiUpload />, color: '#00d4ff' },
    { label: 'Graded', value: stats.graded, icon: <FiCheckCircle />, color: '#00e676' },
    { label: 'Pending Review', value: stats.pending, icon: <FiClock />, color: '#ffab00' },
  ]

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Welcome back, <span className="gradient-text">{user?.name}</span></h1>
          <p className="dashboard-subtitle">Here's your academic overview</p>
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

      <div className="dashboard-grid">
        <div className="dashboard-section">
          <div className="section-header">
            <h2><FiBook /> Recent Assignments</h2>
            <Link to="/assignments" className="view-all">View All</Link>
          </div>
          <div className="card-list">
            {assignments.length === 0 ? (
              <p className="empty-state">No assignments available yet.</p>
            ) : assignments.map(a => (
              <div className="list-card" key={a.id}>
                <div className="list-card-info">
                  <h3>{a.title}</h3>
                  <span className="card-meta">{a.course} · Due: {new Date(a.due_date).toLocaleDateString()}</span>
                </div>
                <span className="card-badge">{a.max_marks} pts</span>
              </div>
            ))}
          </div>
        </div>

        <div className="dashboard-section">
          <div className="section-header">
            <h2><FiTrendingUp /> Recent Submissions</h2>
            <Link to="/submissions" className="view-all">View All</Link>
          </div>
          <div className="card-list">
            {recentSubmissions.length === 0 ? (
              <p className="empty-state">No submissions yet. Start by uploading your first assignment!</p>
            ) : recentSubmissions.map(s => (
              <div className="list-card" key={s.id}>
                <div className="list-card-info">
                  <h3>{s.assignment_title || `Assignment #${s.assignment_id}`}</h3>
                  <span className="card-meta">{s.filename} · {new Date(s.submission_date).toLocaleDateString()}</span>
                </div>
                <span className={`status-badge status-${s.status}`}>{s.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default StudentDashboard
