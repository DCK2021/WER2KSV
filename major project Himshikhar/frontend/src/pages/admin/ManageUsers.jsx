import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import API from '../../api/axios'
import Loading from '../../components/Loading'
import { FiUsers, FiEdit2, FiTrash2, FiX } from 'react-icons/fi'
import '../../styles/dashboard.css'

function ManageUsers() {
  const { showToast } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [editUser, setEditUser] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [filterRole, setFilterRole] = useState('')

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      const res = await API.get('/admin/users')
      setUsers(res.data.users || [])
    } catch (err) {
      showToast('Failed to load users', 'error')
    } finally {
      setLoading(false)
    }
  }

  const saveUser = async () => {
    try {
      await API.put(`/admin/users/${editUser.id}`, editForm)
      showToast('User updated!')
      setEditUser(null)
      fetchUsers()
    } catch (err) {
      showToast(err.response?.data?.error || 'Update failed', 'error')
    }
  }

  const deleteUser = async (id) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return
    try {
      await API.delete(`/admin/users/${id}`)
      showToast('User deleted')
      fetchUsers()
    } catch (err) {
      showToast(err.response?.data?.error || 'Delete failed', 'error')
    }
  }

  const filtered = filterRole ? users.filter(u => u.role === filterRole) : users

  if (loading) return <Loading message="Loading users..." />

  return (
    <div className="dashboard">
      <div className="page-header">
        <h1><FiUsers /> Manage Users</h1>
        <p>View, edit, and manage platform users</p>
      </div>

      <div className="filter-bar">
        <select value={filterRole} onChange={(e) => setFilterRole(e.target.value)}>
          <option value="">All Roles</option>
          <option value="student">Students</option>
          <option value="instructor">Instructors</option>
          <option value="admin">Admins</option>
        </select>
        <span className="filter-count">{filtered.length} users</span>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Joined</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(u => (
              <tr key={u.id}>
                <td>#{u.id}</td>
                <td className="cell-primary">{u.name}</td>
                <td>{u.email}</td>
                <td><span className={`role-badge role-${u.role}`}>{u.role}</span></td>
                <td>{u.created_at ? new Date(u.created_at).toLocaleDateString() : 'N/A'}</td>
                <td className="action-cell">
                  <button className="btn-icon" title="Edit"
                    onClick={() => { setEditUser(u); setEditForm({ name: u.name, email: u.email, role: u.role }) }}>
                    <FiEdit2 />
                  </button>
                  <button className="btn-icon danger" title="Delete" onClick={() => deleteUser(u.id)}>
                    <FiTrash2 />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Edit Modal */}
      {editUser && (
        <div className="modal-overlay" onClick={() => setEditUser(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit User: {editUser.name}</h2>
              <button className="modal-close" onClick={() => setEditUser(null)}><FiX /></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name</label>
                <input value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input value={editForm.email || ''} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Role</label>
                <select value={editForm.role || ''} onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}>
                  <option value="student">Student</option>
                  <option value="instructor">Instructor</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setEditUser(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={saveUser}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ManageUsers
