import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import API from '../../api/axios'
import Loading from '../../components/Loading'
import { FiClock, FiFile, FiMessageSquare } from 'react-icons/fi'
import '../../styles/dashboard.css'

function SubmissionHistory() {
  const { showToast } = useAuth()
  const [submissions, setSubmissions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchSubmissions()
  }, [])

  const fetchSubmissions = async () => {
    try {
      const res = await API.get('/submissions')
      setSubmissions(res.data.submissions || [])
    } catch (err) {
      showToast('Failed to load submissions', 'error')
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <Loading message="Loading submissions..." />

  return (
    <div className="dashboard">
      <div className="page-header">
        <h1><FiClock /> Submission History</h1>
        <p>Track the status of all your submissions</p>
      </div>

      {submissions.length === 0 ? (
        <div className="empty-state-card">
          <FiFile className="empty-icon" />
          <h3>No Submissions Yet</h3>
          <p>You haven't submitted any assignments. <Link to="/assignments">View assignments</Link> to get started.</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Assignment</th>
                <th>File</th>
                <th>Submitted</th>
                <th>Status</th>
                <th>Feedback</th>
              </tr>
            </thead>
            <tbody>
              {submissions.map(sub => (
                <tr key={sub.id}>
                  <td>
                    <div className="cell-primary">{sub.assignment_title || `Assignment #${sub.assignment_id}`}</div>
                    <div className="cell-secondary">{sub.course}</div>
                  </td>
                  <td><span className="file-badge"><FiFile /> {sub.filename}</span></td>
                  <td>{new Date(sub.submission_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                  <td><span className={`status-badge status-${sub.status}`}>{sub.status}</span></td>
                  <td>
                    {sub.has_feedback && sub.feedback?.published ? (
                      <Link to={`/feedback/${sub.id}`} className="btn btn-sm btn-outline">
                        <FiMessageSquare /> View
                      </Link>
                    ) : sub.has_feedback ? (
                      <span className="text-muted">Pending review</span>
                    ) : (
                      <span className="text-muted">Not available</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default SubmissionHistory
