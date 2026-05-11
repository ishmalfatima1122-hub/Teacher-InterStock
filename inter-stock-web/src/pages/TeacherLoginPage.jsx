import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Button from '../components/Button'
import TextField from '../components/TextField'
import PublicHeader from '../components/PublicHeader'

const TeacherLoginPage = () => {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [step, setStep] = useState('email') // email, otp, register, login
  const [formData, setFormData] = useState({
    email: '',
    otp: '',
    name: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isExistingTeacher, setIsExistingTeacher] = useState(false)

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
    if (error) {
      setError('')
    }
  }

  const generateAndSendOTP = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      if (!formData.email) {
        throw new Error('Please enter your email address')
      }

      const gmailRegex = /@gmail\.com$/i
      if (!gmailRegex.test(formData.email)) {
        throw new Error('Please use a valid @gmail.com address.')
      }

      const checkResponse = await fetch(`http://localhost:5000/api/users/check-email/${encodeURIComponent(formData.email)}`)

      if (!checkResponse.ok) {
        throw new Error('Failed to verify email. Please try again.')
      }

      const checkData = await checkResponse.json()

      if (checkData.exists && checkData.role === 'teacher') {
        setIsExistingTeacher(true)
        setStep('login')
        setSuccessMessage('Welcome back! Please login with your password.')
      } else if (checkData.exists && checkData.role !== 'teacher') {
        throw new Error('This email is registered as a student. Please use the student login.')
      } else {
        const otpRes = await fetch('http://localhost:5000/api/send-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: formData.email }),
        })
        if (!otpRes.ok) {
          const errData = await otpRes.json()
          throw new Error(errData.error || 'Failed to send OTP')
        }
        setSuccessMessage(`OTP sent to ${formData.email}. Check your inbox!`)
        setTimeout(() => {
          setStep('otp')
          setSuccessMessage('')
        }, 1500)
      }
    } catch (error) {
      setError(error.message || 'Failed to send OTP. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const verifyOTP = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      if (!formData.otp) {
        throw new Error('Please enter the OTP')
      }

      const res = await fetch('http://localhost:5000/api/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email, otp: formData.otp }),
      })
      if (!res.ok) {
        const errData = await res.json()
        throw new Error(errData.error || 'OTP verification failed')
      }

      setSuccessMessage('OTP verified successfully! Please register.')
      setStep('register')
    } catch (error) {
      setError(error.message || 'Failed to verify OTP. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const { name, phone, password, confirmPassword } = formData;

      // 1. Check if empty first
      if (!name || !password || !confirmPassword) {
        throw new Error('Please fill in all required fields');
      }

      // 2. Check Password Complexity (Move this up)
      const passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).+$/;

      if (password.length < 6) {
        throw new Error('Password must be at least 6 characters');
      }

      if (!passwordRegex.test(password)) {
        throw new Error('Password must contain at least one capital letter, one number, and one special character');
      }

      if (password !== confirmPassword) {
        throw new Error('Passwords do not match');
      }

      // 3. Then check Name and Phone
      const nameRegex = /^[A-Za-z][A-Za-z\s]*$/;
      if (!nameRegex.test(name)) {
        throw new Error('Name must start with a letter and contain only alphabets and spaces');
      }

      // ... rest of your fetch call

      const response = await fetch('http://localhost:5000/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          firstName: name.split(' ')[0],
          lastName: name.split(' ').slice(1).join(' ') || '',
          email: formData.email,
          password: formData.password,
          role: 'teacher',
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to create account')
      }

      const data = await response.json()
      console.log('Teacher registered in MongoDB:', data)

      setSuccessMessage('Registration successful! Logging you in...')
      setTimeout(async () => {
        await login(formData.email, formData.password)
        navigate('/teacher-dashboard')
      }, 1500)
    } catch (error) {
      setError(error.message || 'Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const { password } = formData

      if (!password) {
        throw new Error('Please enter your password')
      }

      const response = await fetch('http://localhost:5000/api/users/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          password: password,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Invalid email or password')
      }

      const data = await response.json()

      const userData = {
        token: data.token,
        id: data.user.id,
        email: data.user.email,
        name: `${data.user.firstName} ${data.user.lastName}`.trim(),
        firstName: data.user.firstName,
        lastName: data.user.lastName,
        role: data.user.role,
        phone: data.user.phone || '',
        profilePhoto: data.user.profilePhoto || '',
      }

      setSuccessMessage('Login successful! Redirecting...')
      setTimeout(async () => {
        await login(userData)
        navigate('/teacher-dashboard')
      }, 1500)
    } catch (error) {
      setError(error.message || 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ fontFamily: 'Roboto, sans-serif' }} className="min-h-screen flex flex-col">
      <PublicHeader />
      <div className="flex-grow flex items-center justify-center px-6 py-8">
        <div className="max-w-md w-full mx-auto">
          <h1 className="text-3xl font-bold font-orbitron text-center text-primary mb-8">
            InterStock
          </h1>

          {/* Step Indicator - Dynamic based on user type */}
          <div className="flex justify-between mb-8">
            {isExistingTeacher ? (
              ['Email', 'Login'].map((label, idx) => (
                <div key={idx} className="flex flex-col items-center flex-1">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${(idx === 0 && step === 'email') || (idx === 1 && step === 'login')
                    ? 'bg-primary text-white'
                    : (idx === 0 && step === 'login')
                      ? 'bg-green-500 text-white'
                      : 'bg-gray-200 text-gray-600'
                    }`}>
                    {(idx === 0 && step === 'login') ? '✔' : idx + 1}
                  </div>
                  <p className="text-xs text-text-secondary-light mt-1">{label}</p>
                </div>
              ))
            ) : (
              ['Email', 'OTP', 'Register'].map((label, idx) => (
                <div key={idx} className="flex flex-col items-center flex-1">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${step === ['email', 'otp', 'register'][idx]
                    ? 'bg-primary text-white'
                    : ['email', 'otp', 'register'].indexOf(step) > idx
                      ? 'bg-green-500 text-white'
                      : 'bg-gray-200 text-gray-600'
                    }`}>
                    {['email', 'otp', 'register'].indexOf(step) > idx ? '✔' : idx + 1}
                  </div>
                  <p className="text-xs text-text-secondary-light mt-1">{label}</p>
                </div>
              ))
            )}
          </div>

          {/* Email Step */}
          {step === 'email' && (
            <div>
              <h2 className="text-2xl font-medium font-orbitron mb-6 text-center">
                Teacher Login
              </h2>
              <p className="text-sm text-text-secondary-light mb-6 text-center">
                Enter your email to get started
              </p>

              <form onSubmit={generateAndSendOTP} className="space-y-6">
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
                  label="Email Address"
                  name="email"
                  type="email"
                  placeholder="your.email@gmail.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Sending OTP...' : 'Verify Email'}
                </Button>
              </form>
            </div>
          )}

          {/* OTP Step */}
          {step === 'otp' && (
            <div>
              <h2 className="text-2xl font-medium font-orbitron mb-6 text-center">
                Verify OTP
              </h2>
              <p className="text-sm text-text-secondary-light mb-6 text-center">
                Enter the OTP sent to your email
              </p>

              <form onSubmit={verifyOTP} className="space-y-6">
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

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Verifying...' : 'Verify OTP'}
                </Button>
              </form>

              <button
                onClick={() => {
                  setStep('email')
                  setFormData({ ...formData, otp: '' })
                  setError('')
                }}
                className="w-full mt-4 text-primary text-sm font-medium hover:underline text-center"
              >
                Use Different Email
              </button>
            </div>
          )}

          {/* Register Step */}
          {step === 'register' && (
            <div>
              <h2 className="text-2xl font-medium font-orbitron mb-6 text-center">
                Create Your Account
              </h2>
              <p className="text-sm text-text-secondary-light mb-6 text-center">
                {formData.email}
              </p>

              <form onSubmit={handleRegister} className="space-y-6">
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
                  label="Full Name"
                  name="name"
                  placeholder="Your full name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />

                <TextField
                  label="Phone Number (Optional)"
                  name="phone"
                  placeholder="+92-300-1234567"
                  value={formData.phone}
                  onChange={handleChange}
                />

                <TextField
                  label="Password"
                  name="password"
                  type="password"
                  placeholder="At least 6 characters"
                  value={formData.password}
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

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Creating Account...' : 'Create Account'}
                </Button>
              </form>
            </div>
          )}

          {/* Login Step */}
          {step === 'login' && (
            <div>
              <h2 className="text-2xl font-medium font-orbitron mb-6 text-center">
                Welcome Back!
              </h2>
              <p className="text-sm text-text-secondary-light mb-6 text-center">
                {formData.email}
              </p>

              <form onSubmit={handleLogin} className="space-y-6">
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
                  label="Password"
                  name="password"
                  type="password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />

                <div className="text-right">
                  <Link to="/teacher-forgot-password">
                    <button
                      type="button"
                      className="text-primary text-sm font-medium hover:underline"
                    >
                      Forgot Password?
                    </button>
                  </Link>
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Logging in...' : 'Login'}
                </Button>
              </form>

              <button
                onClick={() => {
                  setStep('email')
                  setFormData({ email: '', otp: '', name: '', phone: '', password: '', confirmPassword: '' })
                  setError('')
                  setSuccessMessage('')
                }}
                className="w-full mt-4 text-primary text-sm font-medium hover:underline text-center"
              >
                Use Different Email
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default TeacherLoginPage
