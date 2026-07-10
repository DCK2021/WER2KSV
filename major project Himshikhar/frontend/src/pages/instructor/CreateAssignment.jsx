import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import API from '../../api/axios'
import { FiPlus, FiCalendar, FiAward, FiBook } from 'react-icons/fi'
import '../../styles/assignments.css'

function CreateAssignment() {
  const { showToast } = useAuth()
  const [form, setForm] = useState({
    title: '', description: '', course: '', due_date: '', max_marks: 100
  })
  const [courses, setCourses] = useState([])
  const [assignments, setAssignments] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [courseRes, assignRes] = await Promise.all([
        API.get('/courses'),
        API.get('/assignments')
      ])
      setCourses(courseRes.data.courses || [])
      setAssignments(assignRes.data.assignments || [])
    } catch (err) {
      console.error(err)
    }
  }

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title || !form.description || !form.course || !form.due_date) {
      showToast('Please fill in all required fields', 'error')
      return
    }
    setLoading(true)
    try {
      await API.post('/assignments', {
        ...form,
        max_marks: parseInt(form.max_marks)
      })
      showToast('Assignment created successfully!')
      setForm({ title: '', description: '', course: '', due_date: '', max_marks: 100 })
      fetchData()
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to create assignment', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="assignments-page">
      <div className="page-header">
        <h1><FiPlus /> Create Assignment</h1>
        <p>Create a new assignment for your students</p>
      </div>

      <div className="form-layout">
        <div className="form-card">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="title">Assignment Title *</label>
              <input id="title" name="title" type="text" value={form.title}
                onChange={handleChange} placeholder="e.g., Python Data Structures" />
            </div>

            <div className="form-group">
              <label htmlFor="description">Description *</label>
              <textarea id="description" name="description" rows="4" value={form.description}
                onChange={handleChange} placeholder="Describe the assignment requirements..." />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="course">Course *</label>
                <select id="course" name="course" value={form.course} onChange={handleChange}>
                  <option value="">Select course</option>
                  {courses.map(c => (
                    <option key={c.id} value={`${c.code} ${c.name}`}>{c.code} — {c.name}</option>
                  ))}
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="max_marks"><FiAward /> Max Marks *</label>
                <input id="max_marks" name="max_marks" type="number" min="1" max="1000"
                  value={form.max_marks} onChange={handleChange} />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="due_date"><FiCalendar /> Due Date *</label>
              <input id="due_date" name="due_date" type="datetime-local"
                value={form.due_date} onChange={handleChange} />
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
              {loading ? 'Creating...' : 'Create Assignment'}
            </button>
          </form>
        </div>

        <div className="sidebar-list">
          <h3><FiBook /> Existing Assignments ({assignments.length})</h3>
          <div className="card-list">
            {assignments.slice(0, 8).map(a => (
              <div className="list-card" key={a.id}>
                <div className="list-card-info">
                  <h4>{a.title}</h4>
                  <span className="card-meta">{a.course} · {a.max_marks} pts</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default CreateAssignment
