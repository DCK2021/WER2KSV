import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import API from '../../api/axios'
import Loading from '../../components/Loading'
import FileUpload from '../../components/FileUpload'
import { FiBook, FiCalendar, FiAward, FiUpload, FiX } from 'react-icons/fi'
import '../../styles/assignments.css'

function StudentAssignments() {
  const { showToast } = useAuth()
  const [assignments, setAssignments] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploadModal, setUploadModal] = useState(null) // assignment object or null
  const [selectedFile, setSelectedFile] = useState(null)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    fetchAssignments()
  }, [])

  const fetchAssignments = async () => {
    try {
      const res = await API.get('/assignments')
      setAssignments(res.data.assignments || [])
    } catch (err) {
      showToast('Failed to load assignments', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleUpload = async () => {
    if (!selectedFile || !uploadModal) return

    setUploading(true)
    const formData = new FormData()
    formData.append('file', selectedFile)
    formData.append('assignment_id', uploadModal.id)

    try {
      await API.post('/submissions', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      showToast('Assignment submitted successfully!')
      setUploadModal(null)
      setSelectedFile(null)
      fetchAssignments()
    } catch (err) {
      showToast(err.response?.data?.error || 'Upload failed', 'error')
    } finally {
      setUploading(false)
    }
  }

  if (loading) return <Loading message="Loading assignments..." />

  return (
    <div className="assignments-page">
      <div className="page-header">
        <h1><FiBook /> Assignments</h1>
        <p>View and submit your assignments</p>
      </div>

      <div className="assignments-grid">
        {assignments.length === 0 ? (
          <div className="empty-state-card">
            <FiBook className="empty-icon" />
            <h3>No Assignments Yet</h3>
            <p>Your instructor hasn't created any assignments yet. Check back soon!</p>
          </div>
        ) : assignments.map(assignment => {
          const isPastDue = new Date(assignment.due_date) < new Date()
          return (
            <div className={`assignment-card ${isPastDue ? 'past-due' : ''}`} key={assignment.id}>
              <div className="assignment-card-header">
                <span className="course-tag">{assignment.course}</span>
                {isPastDue && <span className="due-tag">Past Due</span>}
              </div>
              <h3>{assignment.title}</h3>
              <p className="assignment-desc">{assignment.description}</p>
              <div className="assignment-meta">
                <span><FiCalendar /> Due: {new Date(assignment.due_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                <span><FiAward /> {assignment.max_marks} marks</span>
              </div>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => setUploadModal(assignment)}
                disabled={isPastDue}
              >
                <FiUpload /> {isPastDue ? 'Closed' : 'Submit'}
              </button>
            </div>
          )
        })}
      </div>

      {/* Upload Modal */}
      {uploadModal && (
        <div className="modal-overlay" onClick={() => setUploadModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Submit: {uploadModal.title}</h2>
              <button className="modal-close" onClick={() => setUploadModal(null)}><FiX /></button>
            </div>
            <div className="modal-body">
              <p className="modal-info">
                <strong>Course:</strong> {uploadModal.course}<br />
                <strong>Max Marks:</strong> {uploadModal.max_marks}<br />
                <strong>Due:</strong> {new Date(uploadModal.due_date).toLocaleString()}
              </p>
              <FileUpload onFileSelect={setSelectedFile} />
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setUploadModal(null)}>Cancel</button>
              <button
                className="btn btn-primary"
                onClick={handleUpload}
                disabled={!selectedFile || uploading}
              >
                {uploading ? 'Uploading...' : 'Submit Assignment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default StudentAssignments
