/**
 * authFetch - a thin wrapper around fetch() that automatically
 * attaches the JWT Authorization header from localStorage.
 *
 * Usage:
 *   import authFetch from '../utils/authFetch'
 *   const res = await authFetch('/api/assignments', { method: 'POST', body: ... })
 */
const authFetch = (url, options = {}) => {
  const token = localStorage.getItem('authToken')
  return fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })
}

export default authFetch
