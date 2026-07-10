import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import API from '../../api/axios'
import Loading from '../../components/Loading'
import { FiBarChart2, FiTrendingUp, FiPieChart } from 'react-icons/fi'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend, AreaChart, Area
} from 'recharts'
import '../../styles/analytics.css'

const COLORS = ['#6c63ff', '#00d4ff', '#00e676', '#ffab00', '#ff5252', '#e040fb', '#40c4ff', '#69f0ae']

function Analytics() {
  const { showToast } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAnalytics()
  }, [])

  const fetchAnalytics = async () => {
    try {
      const res = await API.get('/analytics')
      setData(res.data.analytics)
    } catch (err) {
      showToast('Failed to load analytics', 'error')
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <Loading message="Loading analytics..." />
  if (!data) return <div className="dashboard"><p>No analytics data available.</p></div>

  const { overview, submission_status, feedback_status, score_distribution, assignment_stats, common_issues, submissions_timeline } = data

  // Prepare chart data
  const statusData = [
    { name: 'Submitted', value: submission_status?.submitted || 0 },
    { name: 'Reviewed', value: submission_status?.reviewed || 0 },
    { name: 'Graded', value: submission_status?.graded || 0 },
  ]

  const feedbackStatusData = [
    { name: 'Pending', value: feedback_status?.pending || 0 },
    { name: 'Approved', value: feedback_status?.approved || 0 },
    { name: 'Published', value: feedback_status?.published || 0 },
  ]

  const scoreData = Object.entries(score_distribution || {}).map(([range, count]) => ({
    range, count
  }))

  const issuesData = (common_issues || []).slice(0, 6)

  return (
    <div className="analytics-page">
      <div className="page-header">
        <h1><FiBarChart2 /> Analytics Dashboard</h1>
        <p>Insights across all assignments and submissions</p>
      </div>

      {/* Overview Cards */}
      <div className="analytics-overview">
        <div className="analytics-card accent-purple">
          <span className="analytics-value">{overview?.total_submissions || 0}</span>
          <span className="analytics-label">Total Submissions</span>
        </div>
        <div className="analytics-card accent-cyan">
          <span className="analytics-value">{overview?.average_score || 0}</span>
          <span className="analytics-label">Average Score</span>
        </div>
        <div className="analytics-card accent-green">
          <span className="analytics-value">{overview?.approval_rate || 0}%</span>
          <span className="analytics-label">Approval Rate</span>
        </div>
        <div className="analytics-card accent-amber">
          <span className="analytics-value">{overview?.total_students || 0}</span>
          <span className="analytics-label">Students</span>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="charts-grid">
        <div className="chart-container">
          <h3><FiPieChart /> Submission Status</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={statusData} cx="50%" cy="50%" outerRadius={100} innerRadius={50}
                dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                {statusData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
              </Pie>
              <Tooltip contentStyle={{ background: '#1a1a3e', border: '1px solid rgba(108,99,255,0.3)', borderRadius: '8px', color: '#e0e0ff' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-container">
          <h3><FiBarChart2 /> Score Distribution</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={scoreData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis dataKey="range" stroke="#8888aa" />
              <YAxis stroke="#8888aa" />
              <Tooltip contentStyle={{ background: '#1a1a3e', border: '1px solid rgba(108,99,255,0.3)', borderRadius: '8px', color: '#e0e0ff' }} />
              <Bar dataKey="count" fill="#6c63ff" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="charts-grid">
        <div className="chart-container">
          <h3><FiTrendingUp /> Submissions Timeline</h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={submissions_timeline || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis dataKey="date" stroke="#8888aa" tick={{ fontSize: 11 }} />
              <YAxis stroke="#8888aa" />
              <Tooltip contentStyle={{ background: '#1a1a3e', border: '1px solid rgba(108,99,255,0.3)', borderRadius: '8px', color: '#e0e0ff' }} />
              <Area type="monotone" dataKey="count" stroke="#00d4ff" fill="url(#areaGradient)" strokeWidth={2} />
              <defs>
                <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00d4ff" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#00d4ff" stopOpacity={0} />
                </linearGradient>
              </defs>
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-container">
          <h3><FiPieChart /> Feedback Status</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={feedbackStatusData} cx="50%" cy="50%" outerRadius={100} innerRadius={50}
                dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                {feedbackStatusData.map((_, i) => <Cell key={i} fill={COLORS[i + 3]} />)}
              </Pie>
              <Tooltip contentStyle={{ background: '#1a1a3e', border: '1px solid rgba(108,99,255,0.3)', borderRadius: '8px', color: '#e0e0ff' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Common Issues */}
      {issuesData.length > 0 && (
        <div className="chart-container full-width">
          <h3>🔍 Common Improvement Areas</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={issuesData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis type="number" stroke="#8888aa" />
              <YAxis dataKey="issue" type="category" stroke="#8888aa" width={150} tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ background: '#1a1a3e', border: '1px solid rgba(108,99,255,0.3)', borderRadius: '8px', color: '#e0e0ff' }} />
              <Bar dataKey="count" fill="#e040fb" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Assignment Performance Table */}
      {assignment_stats && assignment_stats.length > 0 && (
        <div className="chart-container full-width">
          <h3>📊 Assignment Performance</h3>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Assignment</th>
                  <th>Course</th>
                  <th>Submissions</th>
                  <th>Avg Score</th>
                  <th>Max Marks</th>
                  <th>Performance</th>
                </tr>
              </thead>
              <tbody>
                {assignment_stats.map(a => {
                  const percent = a.max_marks > 0 ? Math.round((a.average_score / a.max_marks) * 100) : 0
                  return (
                    <tr key={a.assignment_id}>
                      <td className="cell-primary">{a.title}</td>
                      <td>{a.course}</td>
                      <td>{a.submission_count}</td>
                      <td>{a.average_score}</td>
                      <td>{a.max_marks}</td>
                      <td>
                        <div className="mini-bar">
                          <div className="mini-bar-fill" style={{
                            width: `${percent}%`,
                            background: percent >= 70 ? '#00e676' : percent >= 50 ? '#ffab00' : '#ff5252'
                          }}></div>
                          <span>{percent}%</span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export default Analytics
