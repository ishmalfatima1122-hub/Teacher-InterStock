import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { io } from 'socket.io-client'
import BackButton from '../components/BackButton'
import { useAuth } from '../context/AuthContext'
import authFetch from '../utils/authFetch'
import {
  Trash2, Pin, PinOff, MicOff, Mic, Radio, Users,
  MessageCircle, ShieldAlert, CheckCircle2, Clock,
} from 'lucide-react'

const API_BASE = 'http://localhost:5000/api'
const SOCKET_URL = 'http://localhost:5000'

// ─── Helpers ──────────────────────────────────────────────────────────────────
const formatTime = (ts) =>
  new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

const Avatar = ({ name }) => {
  const colors = [
    'bg-indigo-500', 'bg-cyan-500', 'bg-emerald-500',
    'bg-violet-500', 'bg-rose-500', 'bg-amber-500',
  ]

  // Bug fix applied here: parentheses ensure the nullish fallback happens before modulo math
  const idx = (name?.charCodeAt(0) ?? 0) % colors.length

  return (
    <div className={`w-8 h-8 rounded-full ${colors[idx]} flex items-center justify-center text-white text-xs font-bold shrink-0`}>
      {name?.[0]?.toUpperCase() ?? '?'}
    </div>
  )
}

// ─── Main Component ────────────────────────────────────────────────────────────
const TeacherMonitorChatPage = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user } = useAuth()
  const socketRef = useRef(null)
  const bottomRef = useRef(null)

  const [chatrooms, setChatrooms] = useState([])
  const [selectedRoom, setSelectedRoom] = useState(null)
  const [messages, setMessages] = useState([])
  const [pinnedMessage, setPinnedMessage] = useState(null)
  const [isRoomMuted, setIsRoomMuted] = useState(false)
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)   // { text, type: 'success'|'error' }

  // ── Toast helper ──────────────────────────────────────────────────────────
  const showToast = useCallback((text, type = 'success') => {
    setToast({ text, type })
    setTimeout(() => setToast(null), 3000)
  }, [])

  // ── Boot socket ───────────────────────────────────────────────────────────
  useEffect(() => {
    const socket = io(SOCKET_URL)
    socketRef.current = socket

    // Teacher receives messages too
    socket.on('receive_message', (msg) => {
      setMessages((prev) => [...prev, msg])
    })

    // Someone deleted a message
    socket.on('message_deleted', ({ messageId }) => {
      setMessages((prev) =>
        prev.map((m) => m._id === messageId ? { ...m, isDeleted: true } : m)
      )
      setPinnedMessage((p) => (p?._id === messageId ? null : p))
    })

    // A message was pinned / unpinned
    socket.on('message_pinned', (data) => {
      setMessages((prev) =>
        prev.map((m) =>
          m._id === data.messageId ? { ...m, isPinned: data.isPinned } : { ...m, isPinned: false }
        )
      )
      setPinnedMessage(data.isPinned ? data : null)
    })

    // Room mute state changed
    socket.on('room_muted', ({ isMuted }) => {
      setIsRoomMuted(isMuted)
      showToast(isMuted ? '🔇 Room muted — students cannot send messages.' : '🔊 Room unmuted.', 'success')
    })

    return () => { socket.disconnect() }
  }, [showToast])

  // ── Fetch teacher's chatrooms ─────────────────────────────────────────────
  useEffect(() => {
    if (!user?.id) return
    const load = async () => {
      try {
        setLoading(true)
        const res = await fetch(`${API_BASE}/chatrooms?teacher=${user.id}`)
        if (!res.ok) throw new Error()
        const data = await res.json()
        setChatrooms(data)

        // Auto-select room from query param or first room
        const paramRoomId = searchParams.get('room')
        const target = paramRoomId
          ? data.find((r) => r._id === paramRoomId) ?? data[0]
          : data[0]
        if (target) selectRoom(target, data)
      } catch {
        showToast('Could not load chatrooms. Is the server running?', 'error')
      } finally {
        setLoading(false)
      }
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  // ── Join a room & load its history ───────────────────────────────────────
  const selectRoom = async (room, allRooms = chatrooms) => {
    // Leave previous room
    if (selectedRoom) {
      socketRef.current?.emit('leave_room', selectedRoom._id)
    }

    setSelectedRoom(room)
    setMessages([])
    setPinnedMessage(null)
    setIsRoomMuted(room.isMuted ?? false)

    // Join via socket
    socketRef.current?.emit('join_room', room._id)

    // Fetch message history
    try {
      const res = await fetch(`${API_BASE}/chatrooms/${room._id}/messages`)
      if (!res.ok) throw new Error()
      const history = await res.json()
      setMessages(history)
      // Re-derive pinned message
      const pinned = history.find((m) => m.isPinned && !m.isDeleted)
      setPinnedMessage(pinned ?? null)
    } catch {
      // history unavailable — live messages will still appear
    }
  }

  // ── Auto scroll to bottom on new messages ────────────────────────────────
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // ── Teacher Controls ──────────────────────────────────────────────────────
  const handleDeleteMessage = (msg) => {
    socketRef.current?.emit('delete_message', {
      messageId: msg._id,
      room: selectedRoom._id,
    })
    showToast('Message deleted for everyone.', 'success')
  }

  const handlePinMessage = (msg) => {
    const alreadyPinned = msg.isPinned
    socketRef.current?.emit('pin_message', {
      messageId: msg._id,
      room: selectedRoom._id,
      pin: !alreadyPinned,
    })
    showToast(alreadyPinned ? 'Message unpinned.' : '📌 Message pinned for everyone.', 'success')
  }

  const handleMuteToggle = () => {
    socketRef.current?.emit('mute_room', {
      room: selectedRoom._id,
      mute: !isRoomMuted,
    })
  }

  // ── Visible messages (exclude soft-deleted) ───────────────────────────────
  const visibleMessages = messages.filter((m) => !m.isDeleted)

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-background-light pb-24 flex flex-col">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 text-white px-6 py-8 shrink-0">
        <div className="max-w-7xl mx-auto">
          <BackButton to="/teacher-dashboard" />
          <h1 className="text-3xl font-bold mt-1">Monitor Chat Activity</h1>
          <p className="text-indigo-100 text-sm">Real-time moderation — delete, pin, and mute from one place</p>
        </div>
      </div>

      {/* Body */}
      <div className="max-w-7xl mx-auto w-full px-4 py-6 flex-1 grid grid-cols-1 lg:grid-cols-4 gap-6">

        {/* ── Sidebar: Chatroom List ─────────────────────────────────── */}
        <aside className="lg:col-span-1 space-y-2">
          <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider px-1 mb-3">
            Your Rooms
          </h2>
          {loading ? (
            <div className="text-sm text-gray-400 px-1">Loading…</div>
          ) : chatrooms.length === 0 ? (
            <div className="text-sm text-gray-400 px-1">No chatrooms yet.</div>
          ) : (
            chatrooms.map((room) => {
              const isSelected = selectedRoom?._id === room._id
              return (
                <button
                  key={room._id}
                  id={`sidebar-room-${room._id}`}
                  onClick={() => selectRoom(room)}
                  className={`w-full p-4 rounded-xl text-left transition-all duration-150 border ${isSelected
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                      : 'bg-white border-gray-200 hover:border-indigo-300 hover:shadow-sm'
                    }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <p className={`font-bold text-sm truncate ${isSelected ? 'text-white' : ''}`}>
                      {room.name}
                    </p>
                    {room.isMuted && (
                      <MicOff className={`w-3.5 h-3.5 shrink-0 ml-1 ${isSelected ? 'text-indigo-200' : 'text-amber-500'}`} />
                    )}
                  </div>
                  <div className={`flex items-center gap-1 text-xs ${isSelected ? 'text-indigo-200' : 'text-gray-400'}`}>
                    <Users className="w-3 h-3" />
                    {room.students?.length ?? 0} members
                  </div>
                </button>
              )
            })
          )}
        </aside>

        {/* ── Main Panel ────────────────────────────────────────────── */}
        <main className="lg:col-span-3 flex flex-col gap-4">

          {!selectedRoom ? (
            <div className="card p-12 text-center text-text-secondary-light flex-1">
              <Radio className="w-12 h-12 text-indigo-300 mx-auto mb-3" />
              <p>Select a chatroom from the left to start monitoring.</p>
            </div>
          ) : (
            <>
              {/* Room Header Card */}
              <div className="card p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <h2 className="text-2xl font-bold">{selectedRoom.name}</h2>
                    <span className="text-xs bg-indigo-100 text-indigo-600 px-2.5 py-0.5 rounded-full font-medium">
                      Live
                    </span>
                    {isRoomMuted && (
                      <span className="text-xs bg-amber-100 text-amber-600 px-2.5 py-0.5 rounded-full font-medium flex items-center gap-1">
                        <MicOff className="w-3 h-3" /> Muted
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-text-secondary-light">
                    {selectedRoom.description || 'No description'}
                    <span className="ml-3 text-indigo-600 font-medium">
                      · {selectedRoom.students?.length ?? 0} members
                    </span>
                  </p>
                </div>

                {/* Mute Toggle */}
                <button
                  id="btn-mute-toggle"
                  onClick={handleMuteToggle}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 shrink-0 ${isRoomMuted
                      ? 'bg-green-100 text-green-700 hover:bg-green-200'
                      : 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                    }`}
                >
                  {isRoomMuted ? (
                    <><Mic className="w-4 h-4" /> Unmute Room</>
                  ) : (
                    <><MicOff className="w-4 h-4" /> Mute Room</>
                  )}
                </button>
              </div>

              {/* Pinned Message Banner */}
              {pinnedMessage && (
                <div className="flex items-start gap-3 bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-3">
                  <Pin className="w-4 h-4 text-indigo-500 mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-indigo-500 font-semibold mb-0.5">Pinned by Teacher</p>
                    <p className="text-sm text-indigo-900 font-medium truncate">
                      <span className="text-indigo-400 mr-1">{pinnedMessage.senderName}:</span>
                      {pinnedMessage.content}
                    </p>
                  </div>
                  <button
                    onClick={() => handlePinMessage({ _id: pinnedMessage.messageId ?? pinnedMessage._id, isPinned: true })}
                    className="text-indigo-400 hover:text-indigo-600 transition shrink-0"
                    title="Unpin message"
                  >
                    <PinOff className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Messages Feed */}
              <div className="card p-5 flex flex-col flex-1" style={{ minHeight: '420px' }}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-bold flex items-center gap-2">
                    <MessageCircle className="w-4 h-4 text-indigo-500" />
                    Live Messages
                  </h3>
                  <span className="text-xs text-gray-400">{visibleMessages.length} messages</span>
                </div>

                <div className="flex-1 overflow-y-auto space-y-3 pr-1" style={{ maxHeight: '420px' }}>
                  {visibleMessages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-40 text-text-secondary-light">
                      <MessageCircle className="w-10 h-10 text-gray-200 mb-2" />
                      <p className="text-sm">No messages yet. Waiting for students…</p>
                    </div>
                  ) : (
                    visibleMessages.map((msg) => (
                      <div
                        key={msg._id}
                        className={`group flex items-start gap-3 p-3 rounded-xl transition-colors hover:bg-gray-50 ${msg.isPinned ? 'bg-indigo-50 border border-indigo-200' : 'bg-gray-50/50'
                          }`}
                      >
                        <Avatar name={msg.senderName} />

                        <div className="flex-1 min-w-0">
                          <div className="flex items-baseline gap-2 mb-0.5">
                            <span className="font-semibold text-sm">{msg.senderName}</span>
                            <span className="text-xs text-gray-400 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatTime(msg.createdAt)}
                            </span>
                            {msg.isPinned && (
                              <span className="text-xs text-indigo-500 font-medium flex items-center gap-0.5">
                                <Pin className="w-3 h-3" /> Pinned
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-700 break-words">{msg.content}</p>
                        </div>

                        {/* Action buttons — visible on hover */}
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                          {/* Pin / Unpin */}
                          <button
                            id={`btn-pin-${msg._id}`}
                            onClick={() => handlePinMessage(msg)}
                            title={msg.isPinned ? 'Unpin message' : 'Pin message'}
                            className={`p-1.5 rounded-lg transition-colors ${msg.isPinned
                                ? 'bg-indigo-100 text-indigo-600 hover:bg-indigo-200'
                                : 'bg-gray-100 text-gray-500 hover:bg-indigo-100 hover:text-indigo-600'
                              }`}
                          >
                            {msg.isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                          </button>

                          {/* Delete */}
                          <button
                            id={`btn-delete-msg-${msg._id}`}
                            onClick={() => handleDeleteMessage(msg)}
                            title="Delete message"
                            className="p-1.5 rounded-lg bg-gray-100 text-gray-500 hover:bg-amber-100 hover:text-amber-600 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={bottomRef} />
                </div>
              </div>

              {/* Stats Row */}
              <div className="grid grid-cols-3 gap-4">
                <div className="card p-4 text-center">
                  <div className="text-2xl font-bold text-indigo-600">{visibleMessages.length}</div>
                  <p className="text-xs text-gray-500 mt-0.5">Total Messages</p>
                </div>
                <div className="card p-4 text-center">
                  <div className="text-2xl font-bold text-cyan-600">
                    {new Set(visibleMessages.map((m) => m.senderId)).size}
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">Active Senders</p>
                </div>
                <div className="card p-4 text-center">
                  <div className="text-2xl font-bold text-emerald-600">
                    {visibleMessages.filter((m) => m.isPinned).length}
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">Pinned Messages</p>
                </div>
              </div>

              {/* Moderation Quick-Actions */}
              <div className="card p-5">
                <h3 className="text-base font-bold mb-4 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-indigo-500" />
                  Moderation Tools
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl text-center">
                    <Pin className="w-7 h-7 text-indigo-500 mx-auto mb-1.5" />
                    <p className="text-xs font-semibold text-indigo-700">Pin Message</p>
                    <p className="text-xs text-gray-400 mt-0.5">Hover any message</p>
                  </div>
                  <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl text-center">
                    <Trash2 className="w-7 h-7 text-amber-500 mx-auto mb-1.5" />
                    <p className="text-xs font-semibold text-amber-700">Delete Message</p>
                    <p className="text-xs text-gray-400 mt-0.5">Removes for everyone</p>
                  </div>
                  <div
                    id="quickaction-mute"
                    onClick={handleMuteToggle}
                    className={`p-4 border rounded-xl text-center cursor-pointer transition-colors ${isRoomMuted
                        ? 'bg-green-50 border-green-100 hover:bg-green-100'
                        : 'bg-orange-50 border-orange-100 hover:bg-orange-100'
                      }`}
                  >
                    {isRoomMuted
                      ? <Mic className="w-7 h-7 text-green-600 mx-auto mb-1.5" />
                      : <MicOff className="w-7 h-7 text-orange-500 mx-auto mb-1.5" />
                    }
                    <p className={`text-xs font-semibold ${isRoomMuted ? 'text-green-700' : 'text-orange-700'}`}>
                      {isRoomMuted ? 'Unmute Room' : 'Mute Room'}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">Blocks new messages</p>
                  </div>
                </div>
              </div>
            </>
          )}
        </main>
      </div>

      {/* ── Toast Notification ───────────────────────────────────────────────── */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg text-white text-sm font-medium transition-all duration-300 ${toast.type === 'error' ? 'bg-amber-600' : 'bg-indigo-700'
            }`}
          style={{ animation: 'fadeInScale 0.2s ease-out' }}
        >
          {toast.type === 'error'
            ? <ShieldAlert className="w-4 h-4 shrink-0" />
            : <CheckCircle2 className="w-4 h-4 shrink-0" />
          }
          {toast.text}
        </div>
      )}

      <style>{`
        @keyframes fadeInScale {
          from { opacity: 0; transform: scale(0.95) translateY(6px); }
          to   { opacity: 1; transform: scale(1)    translateY(0); }
        }
      `}</style>
    </div>
  )
}

export default TeacherMonitorChatPage