import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import API from '../../api/axios'
import Loading from '../../components/Loading'
import { FiArrowLeft, FiCheck, FiSend, FiEdit3, FiCpu } from 'react-icons/fi'
import '../../styles/feedback.css'

function FeedbackReview() {
  const { submissionId } = useParams()
  const { showToast } = useAuth()
  const navigate = useNavigate()
  const [submission, setSubmission] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const [editing, setEditing] = useState(false)
  const [editForm, setEditForm] = useState({})
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState('')

  useEffect(() => {
    fetchData()
  }, [submissionId])

  const fetchData = async () => {
    try {
      const subRes = await API.get(`/submissions/${submissionId}`)
      setSubmission(subRes.data.submission)

      try {
        const fbRes = await API.get(`/feedback/submission/${submissionId}`)
        setFeedback(fbRes.data.feedback)
        setEditForm(fbRes.data.feedback)
      } catch {
        setFeedback(null)
      }
    } catch (err) {
      showToast('Failed to load submission', 'error')
    } finally {
      setLoading(false)
    }
  }

  const generateFeedback = async () => {
    setActionLoading('generate')
    try {
      const res = await API.post('/feedback/generate', { submission_id: parseInt(submissionId) })
      setFeedback(res.data.feedback)
      setEditForm(res.data.feedback)
      showToast('AI feedback generated!')
    } catch (err) {
      showToast(err.response?.data?.error || 'Generation failed', 'error')
    } finally {
      setActionLoading('')
    }
  }

  const saveFeedback = async () => {
    setActionLoading('save')
    try {
      const res = await API.put(`/feedback/${feedback.id}`, {
        overall_score: parseFloat(editForm.overall_score),
        strengths: editForm.strengths,
        improvements: editForm.improvements,
        missing_criteria: editForm.missing_criteria,
        instructor_notes: editForm.instructor_notes
      })
      setFeedback(res.data.feedback)
      setEditing(false)
      showToast('Feedback updated!')
    } catch (err) {
      showToast('Failed to save', 'error')
    } finally {
      setActionLoading('')
    }
  }

  const approveFeedback = async () => {
    setActionLoading('approve')
    try {
      const res = await API.put('/feedback/approve', {
        feedback_id: feedback.id,
        instructor_notes: editForm.instructor_notes || feedback.instructor_notes
      })
      setFeedback(res.data.feedback)
      showToast('Feedback approved!')
    } catch (err) {
      showToast('Approval failed', 'error')
    } finally {
      setActionLoading('')
    }
  }

  const publishFeedback = async () => {
    setActionLoading('publish')
    try {
      const res = await API.put('/feedback/publish', { feedback_id: feedback.id })
      setFeedback(res.data.feedback)
      showToast('Feedback published to student!')
    } catch (err) {
      showToast(err.response?.data?.error || 'Publish failed', 'error')
    } finally {
      setActionLoading('')
    }
  }

  if (loading) return <Loading message="Loading review..." />

  return (
    <div className="feedback-page">
      <Link to="/view-submissions" className="back-link"><FiArrowLeft /> Back to Submissions</Link>

      <div className="feedback-header">
        <div>
          <h1>Review Feedback</h1>
          <p className="feedback-subtitle">
            {submission?.assignment_title} · {submission?.student_name} · {submission?.filename}
          </p>
        </div>
        {feedback && (
          <div className="feedback-status-badges">
            <span className={`status-badge ${feedback.approved ? 'status-graded' : 'status-submitted'}`}>
              {feedback.approved ? '✓ Approved' : '○ Not Approved'}
            </span>
            <span className={`status-badge ${feedback.published ? 'status-graded' : 'status-submitted'}`}>
              {feedback.published ? '✓ Published' : '○ Not Published'}
            </span>
          </div>
        )}
      </div>

      {!feedback ? (
        <div className="empty-state-card">
          <FiCpu className="empty-icon" />
          <h3>No Feedback Yet</h3>
          <p>Generate AI feedback for this submission.</p>
          <button className="btn btn-primary" onClick={generateFeedback}
            disabled={actionLoading === 'generate'}>
            <FiCpu /> {actionLoading === 'generate' ? 'Generating...' : 'Generate AI Feedback'}
          </button>
        </div>
      ) : (
        <>
          {/* Score and Confidence */}
          <div className="review-score-row">
            <div className="review-score-card">
              <label>Suggested Score</label>
              {editing ? (
                <input type="number" value={editForm.overall_score || ''}
                  onChange={(e) => setEditForm({ ...editForm, overall_score: e.target.value })}
                  className="score-input" />
              ) : (
                <span className="big-score">{feedback.overall_score}</span>
              )}
            </div>
            <div className="review-score-card">
              <label>AI Confidence</label>
              <span className="big-score">{Math.round(feedback.confidence * 100)}%</span>
            </div>
          </div>

          {/* Editable Feedback Sections */}
          <div className="feedback-grid">
            <div className="feedback-card strengths">
              <h3>Strengths</h3>
              {editing ? (
                <textarea value={editForm.strengths || ''} rows="5"
                  onChange={(e) => setEditForm({ ...editForm, strengths: e.target.value })} />
              ) : (
                <div className="feedback-content">
                  {feedback.strengths?.split('\n').map((l, i) => <p key={i}>{l}</p>)}
                </div>
              )}
            </div>

            <div className="feedback-card improvements">
              <h3>Improvements</h3>
              {editing ? (
                <textarea value={editForm.improvements || ''} rows="5"
                  onChange={(e) => setEditForm({ ...editForm, improvements: e.target.value })} />
              ) : (
                <div className="feedback-content">
                  {feedback.improvements?.split('\n').map((l, i) => <p key={i}>{l}</p>)}
                </div>
              )}
            </div>

            <div className="feedback-card missing">
              <h3>Missing Criteria</h3>
              {editing ? (
                <textarea value={editForm.missing_criteria || ''} rows="3"
                  onChange={(e) => setEditForm({ ...editForm, missing_criteria: e.target.value })} />
              ) : (
                <div className="feedback-content">
                  {feedback.missing_criteria?.split('\n').map((l, i) => <p key={i}>{l}</p>)}
                </div>
              )}
            </div>

            <div className="feedback-card instructor-notes">
              <h3>Instructor Notes</h3>
              {editing ? (
                <textarea value={editForm.instructor_notes || ''} rows="3"
                  placeholder="Add your notes for the student..."
                  onChange={(e) => setEditForm({ ...editForm, instructor_notes: e.target.value })} />
              ) : (
                <div className="feedback-content">
                  <p>{feedback.instructor_notes || 'No instructor notes added yet.'}</p>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="review-actions">
            {editing ? (
              <>
                <button className="btn btn-primary" onClick={saveFeedback}
                  disabled={actionLoading === 'save'}>
                  {actionLoading === 'save' ? 'Saving...' : 'Save Changes'}
                </button>
                <button className="btn btn-outline" onClick={() => { setEditing(false); setEditForm(feedback) }}>
                  Cancel
                </button>
              </>
            ) : (
              <>
                <button className="btn btn-outline" onClick={() => setEditing(true)}>
                  <FiEdit3 /> Edit Feedback
                </button>
                {!feedback.approved && (
                  <button className="btn btn-primary" onClick={approveFeedback}
                    disabled={actionLoading === 'approve'}>
                    <FiCheck /> {actionLoading === 'approve' ? 'Approving...' : 'Approve'}
                  </button>
                )}
                {feedback.approved && !feedback.published && (
                  <button className="btn btn-primary" onClick={publishFeedback}
                    disabled={actionLoading === 'publish'}>
                    <FiSend /> {actionLoading === 'publish' ? 'Publishing...' : 'Publish to Student'}
                  </button>
                )}
              </>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export default FeedbackReview
