import { Routes, Route, Navigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'

// Teacher Auth Pages
import TeacherLoginPage from '../pages/TeacherLoginPage'
import TeacherForgotPasswordPage from '../pages/TeacherForgotPasswordPage'

// Teacher Pages
import TeacherDashboardPage from '../pages/TeacherDashboardPage'
import TeacherUploadAssignmentsPage from '../pages/TeacherUploadAssignmentsPage'
import TeacherUploadQuizzesPage from '../pages/TeacherUploadQuizzesPage'
import TeacherUploadStudyMaterialsPage from '../pages/TeacherUploadStudyMaterialsPage'
import TeacherCreateChatroomsPage from '../pages/TeacherCreateChatroomsPage'
import TeacherMonitorChatPage from '../pages/TeacherMonitorChatPage'
import TeacherCheckSubmissionsPage from '../pages/TeacherCheckSubmissionsPage'
import TeacherReviewPerformancePage from '../pages/TeacherReviewPerformancePage'
import TeacherAnnouncementsPage from '../pages/TeacherAnnouncementsPage'
import TeacherEditProfilePage from '../pages/TeacherEditProfilePage'
import StudentNotificationsPage from '../pages/StudentNotificationsPage'

const AppRouter = () => {
  const { loading } = useApp()

  if (loading) {
    return <div className="flex items-center justify-center h-screen bg-background-light">Loading...</div>
  }

  return (
    <Routes>
      {/* Default route - Teacher Login */}
      <Route path="/" element={<TeacherLoginPage />} />
      
      {/* Teacher Authentication Routes */}
      <Route path="/teacher-login" element={<TeacherLoginPage />} />
      <Route path="/teacher-forgot-password" element={<TeacherForgotPasswordPage />} />

      {/* Teacher Dashboard Routes */}
      <Route path="/teacher-dashboard" element={<TeacherDashboardPage />} />
      <Route path="/teacher-upload-assignments" element={<TeacherUploadAssignmentsPage />} />
      <Route path="/teacher-upload-quizzes" element={<TeacherUploadQuizzesPage />} />
      <Route path="/teacher-upload-materials" element={<TeacherUploadStudyMaterialsPage />} />
      <Route path="/teacher-create-chatrooms" element={<TeacherCreateChatroomsPage />} />
      <Route path="/teacher-monitor-chat" element={<TeacherMonitorChatPage />} />
      <Route path="/teacher-check-submissions" element={<TeacherCheckSubmissionsPage />} />
      <Route path="/teacher-performance" element={<TeacherReviewPerformancePage />} />
      <Route path="/teacher-announcements" element={<TeacherAnnouncementsPage />} />
      <Route path="/teacher-edit-profile" element={<TeacherEditProfilePage />} />

      {/* Student Notifications */}
      <Route path="/notifications" element={<StudentNotificationsPage />} />

      {/* Catch all - redirect to login */}
      <Route path="*" element={<Navigate to="/teacher-login" replace />} />
    </Routes>
  )
}

export default AppRouter




