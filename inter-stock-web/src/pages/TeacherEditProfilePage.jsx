import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Button from '../components/Button'
import TextField from '../components/TextField'
import BackButton from '../components/BackButton'
import { ArrowLeft } from 'lucide-react'

const TeacherEditProfilePage = () => {
  const navigate = useNavigate()
  const { user, logout, deleteAccount, changePassword, updateProfile, updateProfilePhoto } = useAuth()
  const [activeTab, setActiveTab] = useState('edit') // edit, password, faqs, privacy, terms
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
  })
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
    if (error) setError('')
  }

  const handlePasswordChange = (e) => {
    setPasswordData({
      ...passwordData,
      [e.target.name]: e.target.value,
    })
    if (error) setError('')
  }

  const handleUpdateProfile = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccessMessage('')

    try {
      await updateProfile(formData)
      setSuccessMessage('Profile updated successfully!')
      setTimeout(() => setSuccessMessage(''), 3000)
    } catch (err) {
      setError(err.message || 'Failed to update profile')
    } finally {
      setLoading(false)
    }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccessMessage('')

    try {
      if (passwordData.newPassword !== passwordData.confirmPassword) {
        throw new Error('New passwords do not match')
      }
      changePassword(passwordData.currentPassword, passwordData.newPassword)
      setSuccessMessage('Password changed successfully!')
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setTimeout(() => setSuccessMessage(''), 3000)
    } catch (err) {
      setError(err.message || 'Failed to change password')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/teacher-login')
  }

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to delete your account?'
    )
    if (!confirmed) return

    setLoading(true)
    setError('')
    try {
      await deleteAccount()
      navigate('/teacher-login')
    } catch (err) {
      setError(err.message || 'Failed to delete account. Please try again.')
    } finally {
      setLoading(false)
    }
  }


  return (
    <div className="min-h-screen bg-background-light pb-24" style={{ fontFamily: 'Arial, sans-serif' }}>
      {/* Header */}
      <div className="bg-gradient-to-r from-primary to-primary-dark text-white px-6 py-8">
        <div className="max-w-6xl mx-auto">
          <BackButton to="/teacher-dashboard" />
          <h1 className="text-3xl font-bold">Profile Settings</h1>
          <p className="text-blue-100">Manage your teacher profile and preferences</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Tab Navigation */}
        <div className="flex flex-wrap gap-2 mb-8 border-b">
          {[
            { id: 'edit', label: 'Edit Profile' },
            { id: 'password', label: 'Change Password' },
            { id: 'faqs', label: 'FAQs' },
            { id: 'privacy', label: 'Privacy Policy' },
            { id: 'terms', label: 'Terms & Conditions' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 font-medium text-sm transition-colors ${activeTab === tab.id
                ? 'text-primary border-b-2 border-primary'
                : 'text-text-secondary-light hover:text-primary'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Edit Profile Tab */}
        {activeTab === 'edit' && (
          <div className="card p-8">
            <h2 className="text-2xl font-bold mb-6">Edit Profile</h2>
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg mb-4">
                {error}
              </div>
            )}
            {successMessage && (
              <div className="bg-green-50 border border-green-200 text-green-600 px-4 py-3 rounded-lg mb-4">
                {successMessage}
              </div>
            )}
            <form onSubmit={handleUpdateProfile} className="space-y-6">
              <TextField
                label="Full Name"
                name="name"
                placeholder="Enter your full name"
                value={formData.name}
                onChange={handleChange}
              />
              <TextField
                label="Email Address"
                name="email"
                type="email"
                placeholder="your.email@school.com"
                value={formData.email}
                onChange={handleChange}
              />
              <TextField
                label="Phone Number"
                name="phone"
                placeholder="Enter your phone number"
                value={formData.phone}
                onChange={handleChange}
              />
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Updating...' : 'Save Changes'}
              </Button>
            </form>
          </div>
        )}

        {/* Change Password Tab */}
        {activeTab === 'password' && (
          <div className="card p-8">
            <h2 className="text-2xl font-bold mb-6">Change Password</h2>
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg mb-4">
                {error}
              </div>
            )}
            {successMessage && (
              <div className="bg-green-50 border border-green-200 text-green-600 px-4 py-3 rounded-lg mb-4">
                {successMessage}
              </div>
            )}
            <form onSubmit={handleChangePassword} className="space-y-6">
              <TextField
                label="Current Password"
                name="currentPassword"
                type="password"
                placeholder="Enter your current password"
                value={passwordData.currentPassword}
                onChange={handlePasswordChange}
                required
              />
              <TextField
                label="New Password"
                name="newPassword"
                type="password"
                placeholder="Enter your new password"
                value={passwordData.newPassword}
                onChange={handlePasswordChange}
                required
              />
              <TextField
                label="Confirm New Password"
                name="confirmPassword"
                type="password"
                placeholder="Confirm your new password"
                value={passwordData.confirmPassword}
                onChange={handlePasswordChange}
                required
              />
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Updating...' : 'Change Password'}
              </Button>
            </form>
          </div>
        )}

        {/* FAQs Tab */}
        {activeTab === 'faqs' && (
          <div className="card p-8">
            <h2 className="text-2xl font-bold mb-6">Frequently Asked Questions</h2>
            <div className="space-y-6">
              {[
                {
                  q: 'How do I create a new quiz?',
                  a: 'Go to "Upload Quizzes" from the dashboard, click "+ New Quiz", fill in the details, and submit.',
                },
                {
                  q: 'How can I monitor student chat activity?',
                  a: 'Navigate to "Monitor Chat Activity" to view all chatrooms and messages in real-time.',
                },
                {
                  q: 'How do I grade student submissions?',
                  a: 'Go to "Check Submissions" to view all submissions and provide feedback to students.',
                },
                {
                  q: 'Can I edit my profile after registration?',
                  a: 'Yes, you can update your profile information anytime from the Profile Settings.',
                },
                {
                  q: 'How do I send announcements to students?',
                  a: 'Click on "Announcements" and create a new announcement with the desired priority level.',
                },
              ].map((faq, idx) => (
                <div key={idx} className="border-b pb-4">
                  <h3 className="font-bold text-primary mb-2">Q: {faq.q}</h3>
                  <p className="text-text-secondary-light">A: {faq.a}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Privacy Policy Tab */}
        {activeTab === 'privacy' && (
          <div className="card p-8">
            <h2 className="text-2xl font-bold mb-6">Privacy Policy</h2>
            <div className="space-y-4 text-sm text-text-secondary-light leading-relaxed">
              <p>
                <strong className="text-text-primary-dark">1. Introduction</strong>
              </p>
              <p>
                InterStock is committed to protecting your privacy and ensuring you have a positive experience on our platform.
              </p>
              <p>
                <strong className="text-text-primary-dark">2. Information Collection</strong>
              </p>
              <p>
                We collect information you voluntarily provide, including name, email, phone, and profile data.
              </p>
              <p>
                <strong className="text-text-primary-dark">3. Data Usage</strong>
              </p>
              <p>
                Your data is used to improve our services, provide support, and deliver educational content.
              </p>
              <p>
                <strong className="text-text-primary-dark">4. Data Security</strong>
              </p>
              <p>
                We implement industry-standard security measures to protect your personal information.
              </p>
              <p>
                <strong className="text-text-primary-dark">5. Contact Us</strong>
              </p>
              <p>
                If you have privacy concerns, please contact us at privacy@interstock.com
              </p>
            </div>
          </div>
        )}

        {/* Terms & Conditions Tab */}
        {activeTab === 'terms' && (
          <div className="card p-8">
            <h2 className="text-2xl font-bold mb-6">Terms and Conditions</h2>
            <div className="space-y-4 text-sm text-text-secondary-light leading-relaxed">
              <p>
                <strong className="text-text-primary-dark">1. Agreement</strong>
              </p>
              <p>
                By using InterStock, you agree to abide by these terms and conditions.
              </p>
              <p>
                <strong className="text-text-primary-dark">2. Acceptable Use</strong>
              </p>
              <p>
                Users agree not to engage in any activity that violates laws or platform policies.
              </p>
              <p>
                <strong className="text-text-primary-dark">3. User Responsibilities</strong>
              </p>
              <p>
                Teachers are responsible for managing their students and maintaining appropriate conduct.
              </p>
              <p>
                <strong className="text-text-primary-dark">4. Limitation of Liability</strong>
              </p>
              <p>
                InterStock is provided "as is" without warranties. We are not liable for indirect damages.
              </p>
              <p>
                <strong className="text-text-primary-dark">5. Modifications</strong>
              </p>
              <p>
                We reserve the right to modify these terms. Continued use constitutes acceptance.
              </p>
            </div>
          </div>
        )}

        {/* Logout Button */}
        <div className="mt-8 flex gap-4">
          <Button variant="secondary" className="flex-1" onClick={() => navigate(-1)}>
            Back
          </Button>
          <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={handleDeleteAccount} disabled={loading}>
            {loading ? 'Deleting...' : 'Delete Account'}
          </Button>
        </div>
      </div>
    </div>
  )
}

export default TeacherEditProfilePage
