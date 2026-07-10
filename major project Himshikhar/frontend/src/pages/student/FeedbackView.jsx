import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import API from '../../api/axios'
import Loading from '../../components/Loading'
import { FiArrowLeft, FiCheckCircle, FiAlertTriangle, FiTarget, FiTrendingUp } from 'react-icons/fi'
import '../../styles/feedback.css'

function FeedbackView() {
  const { submissionId } = useParams()
  const { showToast } = useAuth()
  const [feedback, setFeedback] = useState(null)
  const [submission, setSubmission] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchFeedback()
  }, [submissionId])

  const fetchFeedback = async () => {
    try {
      const [fbRes, subRes] = await Promise.all([
        API.get(`/feedback/submission/${submissionId}`),
        API.get(`/submissions/${submissionId}`)
      ])
      setFeedback(fbRes.data.feedback)
      setSubmission(subRes.data.submission)
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to load feedback', 'error')
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <Loading message="Loading feedback..." />

  if (!feedback) {
    return (
      <div className="feedback-page">
        <div className="empty-state-card">
          <h3>Feedback Not Available</h3>
          <p>Feedback hasn't been published for this submission yet.</p>
          <Link to="/submissions" className="btn btn-primary">Back to Submissions</Link>
        </div>
      </div>
    )
  }

  const scorePercent = submission ? (feedback.overall_score / (submission.feedback?.overall_score ? 100 : 100)) * 100 : 0
  const scoreColor = feedback.overall_score >= 80 ? '#00e676' : feedback.overall_score >= 60 ? '#ffab00' : '#ff5252'

  return (
    <div className="feedback-page">
      <Link to="/submissions" className="back-link"><FiArrowLeft /> Back to Submissions</Link>

      <div className="feedback-header">
        <div>
          <h1>Assignment Feedback</h1>
          <p className="feedback-subtitle">
            {submission?.assignment_title} · Submitted {new Date(submission?.submission_date).toLocaleDateString()}
          </p>
        </div>
        <div className="score-circle" style={{ '--score-color': scoreColor }}>
          <span className="score-value">{feedback.overall_score}</span>
          <span className="score-label">Score</span>
        </div>
      </div>

      {/* Confidence Indicator */}
      <div className="confidence-bar-container">
        <div className="confidence-info">
          <span>AI Confidence</span>
          <span>{Math.round(feedback.confidence * 100)}%</span>
        </div>
        <div className="confidence-bar">
          <div className="confidence-fill" style={{ width: `${feedback.confidence * 100}%` }}></div>
        </div>
      </div>

      <div className="feedback-grid">
        {/* Strengths */}
        <div className="feedback-card strengths">
          <div className="feedback-card-header">
            <FiCheckCircle className="card-icon success" />
            <h2>Strengths</h2>
          </div>
          <div className="feedback-content">
            {feedback.strengths?.split('\n').map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
        </div>

        {/* Areas for Improvement */}
        <div className="feedback-card improvements">
          <div className="feedback-card-header">
            <FiTrendingUp className="card-icon warning" />
            <h2>Areas for Improvement</h2>
          </div>
          <div className="feedback-content">
            {feedback.improvements?.split('\n').map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
        </div>

        {/* Missing Criteria */}
        {feedback.missing_criteria && (
          <div className="feedback-card missing">
            <div className="feedback-card-header">
              <FiAlertTriangle className="card-icon danger" />
              <h2>Missing Criteria</h2>
            </div>
            <div className="feedback-content">
              {feedback.missing_criteria.split('\n').map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          </div>
        )}

        {/* Instructor Notes */}
        {feedback.instructor_notes && (
          <div className="feedback-card instructor-notes">
            <div className="feedback-card-header">
              <FiTarget className="card-icon primary" />
              <h2>Instructor Notes</h2>
            </div>
            <div className="feedback-content">
              <p>{feedback.instructor_notes}</p>
            </div>
          </div>
        )}
      </div>

      <div className="feedback-disclaimer">
        <p>⚠️ This feedback was generated with AI assistance and reviewed by your instructor.
        The score shown is the instructor-approved assessment.</p>
      </div>
    </div>
  )
}

export default FeedbackView
