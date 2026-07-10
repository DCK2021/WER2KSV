import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'

/* Pages */
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import NotFound from './pages/NotFound'

/* Student Pages */
import StudentDashboard from './pages/student/Dashboard'
import StudentAssignments from './pages/student/Assignments'
import SubmissionHistory from './pages/student/SubmissionHistory'
import FeedbackView from './pages/student/FeedbackView'

/* Instructor Pages */
import InstructorDashboard from './pages/instructor/Dashboard'
import CreateAssignment from './pages/instructor/CreateAssignment'
import CreateRubric from './pages/instructor/CreateRubric'
import ViewSubmissions from './pages/instructor/ViewSubmissions'
import FeedbackReview from './pages/instructor/FeedbackReview'
import Analytics from './pages/instructor/Analytics'

/* Admin Pages */
import AdminDashboard from './pages/admin/Dashboard'
import ManageUsers from './pages/admin/ManageUsers'
import ManageCourses from './pages/admin/ManageCourses'

/* Components */
import ProtectedRoute from './components/ProtectedRoute'
import Navbar from './components/Navbar'
import Toast from './components/Toast'

function App() {
  const { user, toast, clearToast } = useAuth()

  return (
    <div className="app">
      {user && <Navbar />}
      <main className={user ? 'main-content with-nav' : 'main-content'}>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={user ? <Navigate to="/dashboard" /> : <Landing />} />
          <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <Login />} />
          <Route path="/register" element={user ? <Navigate to="/dashboard" /> : <Register />} />

          {/* Dashboard redirect based on role */}
          <Route path="/dashboard" element={
            <ProtectedRoute>
              {user?.role === 'student' ? <StudentDashboard /> :
               user?.role === 'instructor' ? <InstructorDashboard /> :
               user?.role === 'admin' ? <AdminDashboard /> :
               <Navigate to="/login" />}
            </ProtectedRoute>
          } />

          {/* Student Routes */}
          <Route path="/assignments" element={
            <ProtectedRoute><StudentAssignments /></ProtectedRoute>
          } />
          <Route path="/submissions" element={
            <ProtectedRoute><SubmissionHistory /></ProtectedRoute>
          } />
          <Route path="/feedback/:submissionId" element={
            <ProtectedRoute><FeedbackView /></ProtectedRoute>
          } />

          {/* Instructor Routes */}
          <Route path="/create-assignment" element={
            <ProtectedRoute roles={['instructor', 'admin']}><CreateAssignment /></ProtectedRoute>
          } />
          <Route path="/create-rubric" element={
            <ProtectedRoute roles={['instructor', 'admin']}><CreateRubric /></ProtectedRoute>
          } />
          <Route path="/view-submissions" element={
            <ProtectedRoute roles={['instructor', 'admin']}><ViewSubmissions /></ProtectedRoute>
          } />
          <Route path="/review-feedback/:submissionId" element={
            <ProtectedRoute roles={['instructor', 'admin']}><FeedbackReview /></ProtectedRoute>
          } />
          <Route path="/analytics" element={
            <ProtectedRoute roles={['instructor', 'admin']}><Analytics /></ProtectedRoute>
          } />

          {/* Admin Routes */}
          <Route path="/manage-users" element={
            <ProtectedRoute roles={['admin']}><ManageUsers /></ProtectedRoute>
          } />
          <Route path="/manage-courses" element={
            <ProtectedRoute roles={['admin', 'instructor']}><ManageCourses /></ProtectedRoute>
          } />

          {/* 404 */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {toast && <Toast message={toast.message} type={toast.type} onClose={clearToast} />}
    </div>
  )
}

export default App
