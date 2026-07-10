import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import API from '../../api/axios'
import Loading from '../../components/Loading'
import { FiBook, FiPlus, FiEdit2, FiTrash2, FiX } from 'react-icons/fi'
import '../../styles/dashboard.css'

function ManageCourses() {
  const { showToast } = useAuth()
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editCourse, setEditCourse] = useState(null)
  const [form, setForm] = useState({ name: '', code: '', description: '' })

  useEffect(() => {
    fetchCourses()
  }, [])

  const fetchCourses = async () => {
    try {
      const res = await API.get('/courses')
      setCourses(res.data.courses || [])
    } catch (err) {
      showToast('Failed to load courses', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name || !form.code) {
      showToast('Name and code are required', 'error')
      return
    }

    try {
      if (editCourse) {
        await API.put(`/courses/${editCourse.id}`, form)
        showToast('Course updated!')
      } else {
        await API.post('/courses', form)
        showToast('Course created!')
      }
      setForm({ name: '', code: '', description: '' })
      setShowForm(false)
      setEditCourse(null)
      fetchCourses()
    } catch (err) {
      showToast(err.response?.data?.error || 'Operation failed', 'error')
    }
  }

  const deleteCourse = async (id) => {
    if (!window.confirm('Delete this course?')) return
    try {
      await API.delete(`/courses/${id}`)
      showToast('Course deleted')
      fetchCourses()
    } catch (err) {
      showToast(err.response?.data?.error || 'Delete failed', 'error')
    }
  }

  const startEdit = (course) => {
    setEditCourse(course)
    setForm({ name: course.name, code: course.code, description: course.description || '' })
    setShowForm(true)
  }

  if (loading) return <Loading message="Loading courses..." />

  return (
    <div className="dashboard">
      <div className="page-header">
        <h1><FiBook /> Manage Courses</h1>
        <div className="header-actions">
          <button className="btn btn-primary" onClick={() => { setShowForm(true); setEditCourse(null); setForm({ name: '', code: '', description: '' }) }}>
            <FiPlus /> Add Course
          </button>
        </div>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Name</th>
              <th>Description</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {courses.length === 0 ? (
              <tr><td colSpan="4" className="text-center">No courses yet. Create one to get started.</td></tr>
            ) : courses.map(c => (
              <tr key={c.id}>
                <td><span className="course-code-badge">{c.code}</span></td>
                <td className="cell-primary">{c.name}</td>
                <td className="text-muted">{c.description || '—'}</td>
                <td className="action-cell">
                  <button className="btn-icon" onClick={() => startEdit(c)}><FiEdit2 /></button>
                  <button className="btn-icon danger" onClick={() => deleteCourse(c.id)}><FiTrash2 /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create/Edit Modal */}
      {showForm && (
        <div className="modal-overlay" onClick={() => { setShowForm(false); setEditCourse(null) }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editCourse ? 'Edit Course' : 'New Course'}</h2>
              <button className="modal-close" onClick={() => { setShowForm(false); setEditCourse(null) }}><FiX /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Course Code *</label>
                  <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })}
                    placeholder="e.g., CS201" />
                </div>
                <div className="form-group">
                  <label>Course Name *</label>
                  <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g., Data Structures" />
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea value={form.description} rows="3"
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Brief description..." />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => { setShowForm(false); setEditCourse(null) }}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editCourse ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default ManageCourses
