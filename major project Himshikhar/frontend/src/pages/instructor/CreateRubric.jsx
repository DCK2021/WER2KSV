import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import API from '../../api/axios'
import { FiLayers, FiPlus, FiTrash2 } from 'react-icons/fi'
import '../../styles/assignments.css'

function CreateRubric() {
  const { showToast } = useAuth()
  const [assignments, setAssignments] = useState([])
  const [selectedAssignment, setSelectedAssignment] = useState('')
  const [existingRubrics, setExistingRubrics] = useState([])
  const [criteria, setCriteria] = useState([
    { criterion: '', weight: '', description: '' }
  ])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetchAssignments()
  }, [])

  useEffect(() => {
    if (selectedAssignment) fetchRubrics()
  }, [selectedAssignment])

  const fetchAssignments = async () => {
    try {
      const res = await API.get('/assignments')
      setAssignments(res.data.assignments || [])
    } catch (err) {
      console.error(err)
    }
  }

  const fetchRubrics = async () => {
    try {
      const res = await API.get(`/rubrics?assignment_id=${selectedAssignment}`)
      setExistingRubrics(res.data.rubrics || [])
    } catch (err) {
      console.error(err)
    }
  }

  const addCriterion = () => {
    setCriteria([...criteria, { criterion: '', weight: '', description: '' }])
  }

  const removeCriterion = (index) => {
    if (criteria.length > 1) {
      setCriteria(criteria.filter((_, i) => i !== index))
    }
  }

  const updateCriterion = (index, field, value) => {
    const updated = [...criteria]
    updated[index][field] = value
    setCriteria(updated)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!selectedAssignment) {
      showToast('Please select an assignment', 'error')
      return
    }

    const validCriteria = criteria.filter(c => c.criterion && c.weight)
    if (validCriteria.length === 0) {
      showToast('Add at least one criterion with weight', 'error')
      return
    }

    setLoading(true)
    try {
      await API.post('/rubrics/batch', {
        assignment_id: parseInt(selectedAssignment),
        rubrics: validCriteria.map(c => ({
          criterion: c.criterion,
          weight: parseFloat(c.weight),
          description: c.description
        }))
      })
      showToast(`${validCriteria.length} rubric criteria created!`)
      setCriteria([{ criterion: '', weight: '', description: '' }])
      fetchRubrics()
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to create rubrics', 'error')
    } finally {
      setLoading(false)
    }
  }

  const totalWeight = criteria.reduce((sum, c) => sum + (parseFloat(c.weight) || 0), 0)

  return (
    <div className="assignments-page">
      <div className="page-header">
        <h1><FiLayers /> Create Rubric</h1>
        <p>Define grading criteria for an assignment</p>
      </div>

      <div className="form-layout">
        <div className="form-card">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="assignment-select">Assignment *</label>
              <select id="assignment-select" value={selectedAssignment}
                onChange={(e) => setSelectedAssignment(e.target.value)}>
                <option value="">Select an assignment</option>
                {assignments.map(a => (
                  <option key={a.id} value={a.id}>{a.title} ({a.course})</option>
                ))}
              </select>
            </div>

            <div className="rubric-builder">
              <div className="rubric-header-row">
                <h3>Criteria</h3>
                <span className={`weight-total ${totalWeight > 100 ? 'over' : ''}`}>
                  Total Weight: {totalWeight}/100
                </span>
              </div>

              {criteria.map((c, index) => (
                <div className="rubric-row" key={index}>
                  <div className="rubric-fields">
                    <input type="text" placeholder="Criterion name"
                      value={c.criterion}
                      onChange={(e) => updateCriterion(index, 'criterion', e.target.value)} />
                    <input type="number" placeholder="Weight" min="1" max="100"
                      className="weight-input"
                      value={c.weight}
                      onChange={(e) => updateCriterion(index, 'weight', e.target.value)} />
                    <input type="text" placeholder="Description (optional)"
                      value={c.description}
                      onChange={(e) => updateCriterion(index, 'description', e.target.value)} />
                  </div>
                  <button type="button" className="btn-icon danger" onClick={() => removeCriterion(index)}
                    disabled={criteria.length === 1}>
                    <FiTrash2 />
                  </button>
                </div>
              ))}

              <button type="button" className="btn btn-outline btn-sm" onClick={addCriterion}>
                <FiPlus /> Add Criterion
              </button>
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={loading || !selectedAssignment}>
              {loading ? 'Creating...' : 'Save Rubric'}
            </button>
          </form>
        </div>

        <div className="sidebar-list">
          <h3><FiLayers /> Existing Criteria ({existingRubrics.length})</h3>
          <div className="card-list">
            {existingRubrics.length === 0 ? (
              <p className="empty-state">No rubrics defined yet for this assignment.</p>
            ) : existingRubrics.map(r => (
              <div className="list-card" key={r.id}>
                <div className="list-card-info">
                  <h4>{r.criterion}</h4>
                  <span className="card-meta">Weight: {r.weight} · {r.description || 'No description'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default CreateRubric
