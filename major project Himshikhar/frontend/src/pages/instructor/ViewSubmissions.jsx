import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import API from '../../api/axios'
import Loading from '../../components/Loading'
import { FiUpload, FiFilter, FiCpu, FiMessageSquare } from 'react-icons/fi'
import '../../styles/dashboard.css'

function ViewSubmissions() {
  const { showToast } = useAuth()
  const [submissions, setSubmissions] = useState([])
  const [assignments, setAssignments] = useState([])
  const [filterAssignment, setFilterAssignment] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(null)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [subRes, assignRes] = await Promise.all([
        API.get('/submissions'),
        API.get('/assignments')
      ])
      setSubmissions(subRes.data.submissions || [])
      setAssignments(assignRes.data.assignments || [])
    } catch (err) {
      showToast('Failed to load submissions', 'error')
    } finally {
      setLoading(false)
    }
  }

  const generateFeedback = async (submissionId) => {
    setGenerating(submissionId)
    try {
      await API.post('/feedback/generate', { submission_id: submissionId })
      showToast('AI feedback generated! Review it now.')
      fetchData()
    } catch (err) {
      showToast(err.response?.data?.error || 'Generation failed', 'error')
    } finally {
      setGenerating(null)
    }
  }

  const filtered = submissions.filter(s => {
    if (filterAssignment && s.assignment_id !== parseInt(filterAssignment)) return false
    if (filterStatus && s.status !== filterStatus) return false
    return true
  })

  if (loading) return <Loading message="Loading submissions..." />

  return (
    <div className="dashboard">
      <div className="page-header">
        <h1><FiUpload /> All Submissions</h1>
        <p>Review submissions and generate AI feedback</p>
      </div>

      <div className="filter-bar">
        <FiFilter />
        <select value={filterAssignment} onChange={(e) => setFilterAssignment(e.target.value)}>
          <option value="">All Assignments</option>
          {assignments.map(a => (
            <option key={a.id} value={a.id}>{a.title}</option>
          ))}
        </select>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">All Status</option>
          <option value="submitted">Submitted</option>
          <option value="reviewed">Reviewed</option>
          <option value="graded">Graded</option>
        </select>
        <span className="filter-count">{filtered.length} result{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state-card">
          <FiUpload className="empty-icon" />
          <h3>No Submissions Found</h3>
          <p>No submissions match your current filters.</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Assignment</th>
                <th>File</th>
                <th>Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(sub => (
                <tr key={sub.id}>
                  <td>
                    <div className="cell-primary">{sub.student_name}</div>
                    <div className="cell-secondary">{sub.student_email}</div>
                  </td>
                  <td>{sub.assignment_title || `#${sub.assignment_id}`}</td>
                  <td className="text-muted">{sub.filename}</td>
                  <td>{new Date(sub.submission_date).toLocaleDateString()}</td>
                  <td><span className={`status-badge status-${sub.status}`}>{sub.status}</span></td>
                  <td className="action-cell">
                    {!sub.has_feedback ? (
                      <button className="btn btn-sm btn-primary"
                        onClick={() => generateFeedback(sub.id)}
                        disabled={generating === sub.id}>
                        <FiCpu /> {generating === sub.id ? 'Generating...' : 'Generate AI'}
                      </button>
                    ) : (
                      <Link to={`/review-feedback/${sub.id}`} className="btn btn-sm btn-outline">
                        <FiMessageSquare /> Review
                      </Link>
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

export default ViewSubmissions
