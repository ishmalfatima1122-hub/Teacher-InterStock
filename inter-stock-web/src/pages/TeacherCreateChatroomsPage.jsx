import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { io } from 'socket.io-client'
import Button from '../components/Button'
import TextField from '../components/TextField'
import BackButton from '../components/BackButton'
import { useAuth } from '../context/AuthContext'
import authFetch from '../utils/authFetch'
import { MessageSquarePlus, Trash2, Pencil, Radio, Users, X } from 'lucide-react'

const API_BASE = 'http://localhost:5000/api'
const SOCKET_URL = 'http://localhost:5000'

const TeacherCreateChatroomsPage = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const socketRef = useRef(null)

  const [chatrooms, setChatrooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Modal state
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState({ name: '', description: '' })

  // Connect socket once
  useEffect(() => {
    socketRef.current = io(SOCKET_URL)
    return () => { socketRef.current?.disconnect() }
  }, [])

  // Listen for new chatrooms created by this teacher from other sessions
  useEffect(() => {
    const socket = socketRef.current
    if (!socket) return
    socket.on('chatroom_created', (room) => {
      if (room.teacher?._id === user?.id || room.teacher === user?.id) {
        setChatrooms((prev) => [room, ...prev])
      }
    })
    return () => { socket.off('chatroom_created') }
  }, [user])

  useEffect(() => {
    if (!user?.id) return
    fetchChatrooms()
  }, [user])

  const fetchChatrooms = async () => {
    try {
      setLoading(true)
      const res = await fetch(`${API_BASE}/chatrooms?teacher=${user.id}`)
      if (!res.ok) throw new Error('Failed to fetch chatrooms')
      const data = await res.json()
      setChatrooms(data)
    } catch {
      setError('Could not load chatrooms. Is the server running?')
    } finally {
      setLoading(false)
    }
  }

  const openCreateModal = () => {
    setFormData({ name: '', description: '' })
    setEditingId(null)
    setShowModal(true)
  }

  const openEditModal = (room) => {
    setFormData({ name: room.name, description: room.description || '' })
    setEditingId(room._id)
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingId(null)
    setFormData({ name: '', description: '' })
    setError('')
  }

  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.name.trim()) { setError('Chatroom name is required.'); return }
    setSaving(true)
    setError('')
    try {
      if (editingId) {
        const res = await authFetch(`${API_BASE}/chatrooms/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify({ name: formData.name, description: formData.description }),
        })
        if (!res.ok) throw new Error('Failed to update chatroom')
        const data = await res.json()
        setChatrooms((prev) => prev.map((c) => c._id === editingId ? data.chatroom : c))
      } else {
        const res = await authFetch(`${API_BASE}/chatrooms`, {
          method: 'POST',
          body: JSON.stringify({
            name: formData.name,
            description: formData.description,
            teacher: user.id,
          }),
        })
        if (!res.ok) throw new Error('Failed to create chatroom')
        const data = await res.json()
        // Optimistic update + broadcast
        setChatrooms((prev) => [data.chatroom, ...prev])
        socketRef.current?.emit('chatroom_created', data.chatroom)
      }
      closeModal()
    } catch (err) {
      setError(err.message || 'An error occurred')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Permanently delete this chatroom?')) return
    try {
      const res = await authFetch(`${API_BASE}/chatrooms/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to delete chatroom')
      setChatrooms((prev) => prev.filter((c) => c._id !== id))
    } catch (err) {
      setError(err.message || 'Failed to delete')
    }
  }

  return (
    <div className="min-h-screen bg-background-light pb-24">
      {/* Header */}
      <div className="bg-gradient-to-r from-cyan-600 to-cyan-700 text-white px-6 py-8">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div>
            <BackButton to="/teacher-dashboard" />
            <h1 className="text-3xl font-bold mt-1">Chatrooms</h1>
            <p className="text-cyan-100 text-sm">Create and manage your class discussion channels</p>
          </div>
          <button
            id="btn-open-create-chatroom"
            onClick={openCreateModal}
            className="flex items-center gap-2 bg-white text-cyan-700 font-semibold px-5 py-2.5 rounded-xl shadow hover:bg-cyan-50 transition-all duration-200"
          >
            <MessageSquarePlus className="w-5 h-5" />
            New Chatroom
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Error Banner */}
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center gap-2">
            <span>{error}</span>
            <button onClick={() => setError('')} className="ml-auto"><X className="w-4 h-4" /></button>
          </div>
        )}

        {/* Quick Stats */}
        {chatrooms.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="card p-5 flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-cyan-100 flex items-center justify-center">
                <MessageSquarePlus className="w-5 h-5 text-cyan-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-cyan-600">{chatrooms.length}</div>
                <p className="text-xs text-text-secondary-light">Active Rooms</p>
              </div>
            </div>
            <div className="card p-5 flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center">
                <Users className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-indigo-600">
                  {chatrooms.reduce((sum, r) => sum + (r.students?.length ?? 0), 0)}
                </div>
                <p className="text-xs text-text-secondary-light">Total Members</p>
              </div>
            </div>
          </div>
        )}

        {/* Chatrooms List */}
        {loading ? (
          <div className="card p-8 text-center text-text-secondary-light">
            <div className="w-8 h-8 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            Loading chatrooms…
          </div>
        ) : chatrooms.length === 0 ? (
          <div className="card p-12 text-center">
            <MessageSquarePlus className="w-14 h-14 text-cyan-300 mx-auto mb-4" />
            <p className="text-text-secondary-light mb-4 text-lg">No chatrooms yet</p>
            <button
              onClick={openCreateModal}
              className="bg-cyan-600 text-white px-6 py-2.5 rounded-xl font-semibold hover:bg-cyan-700 transition"
            >
              Create Your First Chatroom
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {chatrooms.map((room) => (
              <div
                key={room._id}
                className="card p-6 border-l-4 border-cyan-500 hover:shadow-md transition-shadow duration-200"
              >
                <div className="flex justify-between items-center">
                  <div className="flex-1 min-w-0 mr-4">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="text-xl font-bold truncate">{room.name}</h3>
                      <span className="shrink-0 text-xs bg-cyan-100 text-cyan-700 px-2.5 py-0.5 rounded-full font-medium">
                        {room.students?.length ?? 0} members
                      </span>
                      {room.isMuted && (
                        <span className="shrink-0 text-xs bg-red-100 text-red-600 px-2.5 py-0.5 rounded-full font-medium">
                          🔇 Muted
                        </span>
                      )}
                    </div>
                    <p className="text-text-secondary-light text-sm mb-2 truncate">{room.description}</p>
                    <p className="text-xs text-gray-400">
                      Created {new Date(room.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      id={`btn-monitor-${room._id}`}
                      onClick={() => navigate(`/teacher-monitor-chat?room=${room._id}`)}
                      className="flex items-center gap-1.5 px-3 py-2 bg-indigo-100 text-indigo-600 rounded-lg hover:bg-indigo-200 transition font-medium text-sm"
                    >
                      <Radio className="w-4 h-4" />
                      Monitor
                    </button>
                    <button
                      id={`btn-edit-${room._id}`}
                      onClick={() => openEditModal(room)}
                      className="flex items-center gap-1.5 px-3 py-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition font-medium text-sm"
                    >
                      <Pencil className="w-4 h-4" />
                      Edit
                    </button>
                    <button
                      id={`btn-delete-${room._id}`}
                      onClick={() => handleDelete(room._id)}
                      className="flex items-center gap-1.5 px-3 py-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition font-medium text-sm"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Create / Edit Modal ───────────────────────────────────────── */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 relative animate-[fadeInScale_0.2s_ease-out]"
            style={{ animation: 'fadeInScale 0.2s ease-out' }}
          >
            {/* Close button */}
            <button
              id="btn-close-modal"
              onClick={closeModal}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-full bg-cyan-100 flex items-center justify-center">
                <MessageSquarePlus className="w-5 h-5 text-cyan-600" />
              </div>
              <h2 className="text-2xl font-bold">
                {editingId ? 'Edit Chatroom' : 'Create New Chatroom'}
              </h2>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Chatroom Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="input-chatroom-name"
                  type="text"
                  name="name"
                  placeholder="e.g., Stock Market Q&A"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Description
                </label>
                <textarea
                  id="input-chatroom-description"
                  name="description"
                  placeholder="Describe the purpose of this chatroom…"
                  value={formData.description}
                  onChange={handleChange}
                  rows={3}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition resize-none"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-600 rounded-xl font-semibold hover:bg-gray-200 transition"
                >
                  Cancel
                </button>
                <button
                  id="btn-submit-chatroom"
                  type="submit"
                  disabled={saving}
                  className="flex-1 px-4 py-2.5 bg-cyan-600 text-white rounded-xl font-semibold hover:bg-cyan-700 active:scale-95 transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {saving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      {editingId ? 'Saving…' : 'Creating…'}
                    </>
                  ) : (
                    editingId ? 'Save Changes' : 'Create Chatroom'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeInScale {
          from { opacity: 0; transform: scale(0.95) translateY(10px); }
          to   { opacity: 1; transform: scale(1)    translateY(0); }
        }
      `}</style>
    </div>
  )
}

export default TeacherCreateChatroomsPage
