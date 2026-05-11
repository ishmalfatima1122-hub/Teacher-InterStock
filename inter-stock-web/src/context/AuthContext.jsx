import { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext()

const API_BASE = 'http://localhost:5000/api'

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // On mount: restore session from localStorage cache
  useEffect(() => {
    const token = localStorage.getItem('authToken')
    const userData = localStorage.getItem('userData')
    if (token && userData) {
      try {
        const parsed = JSON.parse(userData)
        setUser(parsed)
      } catch {
        localStorage.removeItem('authToken')
        localStorage.removeItem('userData')
        localStorage.removeItem('userRole')
      }
    }
    setLoading(false)
  }, [])

  // ---- login ----
  // Accepts either (email, password, role) for AuthContext-driven login
  // OR a pre-built userData object when TeacherLoginPage already has the API response
  const login = async (emailOrUserData, password, role = 'student') => {
    // If first arg is an object, the caller already has the user data (from API response)
    if (typeof emailOrUserData === 'object' && emailOrUserData !== null) {
      const { token: incomingToken, ...userInfo } = emailOrUserData
      const userData = userInfo
      const token = incomingToken || `token-${Date.now()}`
      localStorage.setItem('authToken', token)
      localStorage.setItem('userData', JSON.stringify(userData))
      localStorage.setItem('userRole', userData.role || role)
      setUser(userData)
      return userData
    }

    // Otherwise do a standard API login
    const email = emailOrUserData
    const response = await fetch(`${API_BASE}/users/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })

    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.error || 'Invalid email or password')
    }

    const data = await response.json()
    const userData = {
      id: data.user.id,
      email: data.user.email,
      name: `${data.user.firstName} ${data.user.lastName}`.trim(),
      firstName: data.user.firstName,
      lastName: data.user.lastName,
      role: data.user.role,
      phone: data.user.phone || '',
      profilePhoto: data.user.profilePhoto || '',
    }

    // Store the real JWT token returned by the server
    const token = data.token
    localStorage.setItem('authToken', token)
    localStorage.setItem('userData', JSON.stringify(userData))
    localStorage.setItem('userRole', userData.role)
    setUser(userData)
    return userData
  }

  // ---- logout ----
  const logout = () => {
    localStorage.removeItem('authToken')
    localStorage.removeItem('userData')
    localStorage.removeItem('userRole')
    setUser(null)
  }

  // ---- deleteAccount ----
  const deleteAccount = async () => {
    if (!user?.id) throw new Error('User not logged in')

    const response = await fetch(`${API_BASE}/users/${user.id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
      },
    })

    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.error || 'Failed to delete account')
    }

    // Clear session after successful deletion
    logout()
  }

  // ---- changePassword ----
  const changePassword = async (currentPassword, newPassword) => {
    if (!user?.id) throw new Error('User not logged in')

    const response = await fetch(`${API_BASE}/users/${user.id}/password`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    })

    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.error || 'Failed to change password')
    }
  }

  // ---- updateProfile ----
  const updateProfile = async (profileData) => {
    if (!user?.id) throw new Error('User not logged in')

    // Split name if provided as a single string
    const nameParts = (profileData.name || '').trim().split(' ')
    const firstName = nameParts[0] || user.firstName || ''
    const lastName = nameParts.slice(1).join(' ') || user.lastName || ''

    const response = await fetch(`${API_BASE}/users/${user.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
      },
      body: JSON.stringify({
        firstName,
        lastName,
        phone: profileData.phone || '',
      }),
    })

    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.error || 'Failed to update profile')
    }

    const data = await response.json()
    const updatedUserData = {
      ...user,
      name: `${data.user.firstName} ${data.user.lastName}`.trim(),
      firstName: data.user.firstName,
      lastName: data.user.lastName,
      email: data.user.email,
      phone: data.user.phone || '',
    }

    localStorage.setItem('userData', JSON.stringify(updatedUserData))
    setUser(updatedUserData)
  }

  // ---- updateProfilePhoto ----
  const updateProfilePhoto = async (photoBase64) => {
    if (!user?.id) throw new Error('User not logged in')

    const response = await fetch(`${API_BASE}/users/${user.id}/profile-photo`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
      },
      body: JSON.stringify({ profilePhoto: photoBase64 }),
    })

    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.error || 'Failed to update profile photo')
    }

    const updatedUserData = { ...user, profilePhoto: photoBase64 }
    localStorage.setItem('userData', JSON.stringify(updatedUserData))
    setUser(updatedUserData)
  }

  const value = {
    user,
    login,
    logout,
    deleteAccount,
    changePassword,
    updateProfile,
    updateProfilePhoto,
    loading,
    isAuthenticated: !!user,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
