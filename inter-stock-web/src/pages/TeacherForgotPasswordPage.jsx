import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import Button from '../components/Button'
import TextField from '../components/TextField'
import PublicHeader from '../components/PublicHeader'

const TeacherForgotPasswordPage = () => {
  const navigate = useNavigate()
  const [step, setStep] = useState('email') // email, otp, reset
  const [formData, setFormData] = useState({
    email: '',
    otp: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [generatedOTP, setGeneratedOTP] = useState('')


  const API_BASE = 'http://localhost:5000/api'

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
    if (error) {
      setError('')
    }
  }

  const sendResetOTP = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      if (!formData.email) {
        throw new Error('Please enter your email address')
      }

      // Check if teacher exists in MongoDB
      const response = await fetch(`${API_BASE}/users/check-email/${encodeURIComponent(formData.email)}`)
      if (!response.ok) {
        throw new Error('Failed to verify email. Please try again.')
      }
      const data = await response.json()

      if (!data.exists) {
        throw new Error('No account found with this email address')
      }

      if (data.role !== 'teacher') {
        throw new Error('This email is registered as a student, not a teacher')
      }

      // Generate OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString()
      setGeneratedOTP(otp)

      console.log(`Password Reset OTP for ${formData.email}: ${otp}`)
      setSuccessMessage(`OTP sent to ${formData.email}. Check console or use: ${otp}`)
      setStep('otp')
    } catch (error) {
      setError(error.message || 'Failed to send OTP. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const verifyResetOTP = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      if (!formData.otp) {
        throw new Error('Please enter the OTP')
      }

      if (formData.otp !== generatedOTP) {
        throw new Error('Invalid OTP. Please try again.')
      }

      setSuccessMessage('OTP verified! Now set your new password.')
      setStep('reset')
    } catch (error) {
      setError(error.message || 'Failed to verify OTP. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const resetPassword = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      if (!formData.newPassword || !formData.confirmPassword) {
        throw new Error('Please fill in all password fields')
      }

      if (formData.newPassword !== formData.confirmPassword) {
        throw new Error('Passwords do not match')
      }

      if (formData.newPassword.length < 6) {
        throw new Error('Password must be at least 6 characters')
      }

      // Reset password via MongoDB API
      const response = await fetch(`${API_BASE}/users/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email,
          newPassword: formData.newPassword,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to reset password')
      }

      setSuccessMessage('Password reset successfully! Redirecting to login...')
      setTimeout(() => {
        navigate('/teacher-login')
      }, 2000)
    } catch (error) {
      setError(error.message || 'Failed to reset password. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background-light" style={{ fontFamily: 'Roboto, sans-serif' }}>
      <PublicHeader />
      <div className="px-6 py-8">
        <div className="max-w-md mx-auto">
          <h1 className="text-3xl font-bold font-orbitron text-center text-primary mb-8">
            InterStock
          </h1>

          {/* Step Indicator */}
          <div className="flex justify-between mb-8">
            {['Email', 'OTP', 'Reset'].map((label, idx) => (
              <div key={idx} className="flex flex-col items-center">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${step === ['email', 'otp', 'reset'][idx]
                    ? 'bg-primary text-white'
                    : ['email', 'otp', 'reset'].indexOf(step) > idx
                      ? 'bg-green-500 text-white'
                      : 'bg-gray-200 text-gray-600'
                  }`}>
                  {['email', 'otp', 'reset'].indexOf(step) > idx ? '✔' : idx + 1}
                </div>
                <p className="text-xs text-text-secondary-light mt-1">{label}</p>
              </div>
            ))}
          </div>

          {/* Email Step */}
          {step === 'email' && (
            <div>
              <h2 className="text-2xl font-medium font-orbitron mb-6">
                Forgot Password?
              </h2>
              <p className="text-sm text-text-secondary-light mb-6">
                Enter your email to reset your password
              </p>

              <form onSubmit={sendResetOTP} className="space-y-6">
                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">
                    {error}
                  </div>
                )}

                <TextField
                  label="Email Address"
                  name="email"
                  type="email"
                  placeholder="your.email@school.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />

                <Button className="w-full" disabled={loading}>
                  {loading ? 'Sending OTP...' : 'Send Reset OTP'}
                </Button>
              </form>

              <div className="mt-6 text-center">
                <Link to="/teacher-login">
                  <button type="button" className="text-primary text-sm font-medium hover:underline">
                    Back to Login
                  </button>
                </Link>
              </div>
            </div>
          )}

          {/* OTP Step */}
          {step === 'otp' && (
            <div>
              <h2 className="text-2xl font-medium font-orbitron mb-6">
                Verify OTP
              </h2>
              <p className="text-sm text-text-secondary-light mb-6">
                Enter the OTP sent to your email
              </p>

              <form onSubmit={verifyResetOTP} className="space-y-6">
                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">
                    {error}
                  </div>
                )}
                {successMessage && (
                  <div className="bg-blue-50 border border-blue-200 text-blue-600 px-4 py-3 rounded-lg text-sm">
                    {successMessage}
                  </div>
                )}

                <TextField
                  label="Enter OTP"
                  name="otp"
                  placeholder="6-digit OTP"
                  value={formData.otp}
                  onChange={handleChange}
                  maxLength="6"
                  required
                />

                <p className="text-xs text-text-secondary-light text-center">
                  Demo OTP: {generatedOTP}
                </p>

                <Button className="w-full" disabled={loading}>
                  {loading ? 'Verifying...' : 'Verify OTP'}
                </Button>
              </form>

              <button
                onClick={() => {
                  setStep('email')
                  setFormData({ email: formData.email, otp: '', newPassword: '', confirmPassword: '' })
                  setError('')
                }}
                className="w-full mt-4 text-primary text-sm font-medium hover:underline"
              >
                Resend OTP
              </button>
            </div>
          )}

          {/* Reset Password Step */}
          {step === 'reset' && (
            <div>
              <h2 className="text-2xl font-medium font-orbitron mb-6">
                Set New Password
              </h2>
              <p className="text-sm text-text-secondary-light mb-6">
                {formData.email}
              </p>

              <form onSubmit={resetPassword} className="space-y-6">
                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">
                    {error}
                  </div>
                )}
                {successMessage && (
                  <div className="bg-green-50 border border-green-200 text-green-600 px-4 py-3 rounded-lg text-sm">
                    {successMessage}
                  </div>
                )}

                <TextField
                  label="New Password"
                  name="newPassword"
                  type="password"
                  placeholder="At least 6 characters"
                  value={formData.newPassword}
                  onChange={handleChange}
                  required
                />

                <TextField
                  label="Confirm Password"
                  name="confirmPassword"
                  type="password"
                  placeholder="Re-enter password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                />

                <Button className="w-full" disabled={loading}>
                  {loading ? 'Resetting Password...' : 'Reset Password'}
                </Button>
              </form>
            </div>
          )}

          {/* Demo Info */}
          <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-xs font-bold text-blue-700 mb-2">For Testing:</p>
            <p className="text-xs text-blue-600">Email: teacher@school.com</p>
            <p className="text-xs text-blue-600 mt-2">OTP will be shown on screen</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default TeacherForgotPasswordPage
