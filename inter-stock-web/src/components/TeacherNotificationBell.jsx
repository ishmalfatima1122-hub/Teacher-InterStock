import { useState, useEffect, useRef, useCallback } from 'react';
import { Bell, CheckCheck, X, ClipboardList, FileText, BookOpen, Megaphone, FolderOpen } from 'lucide-react';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';

const API_BASE = 'http://localhost:5000/api';
const SOCKET_URL = 'http://localhost:5000';

// ─── Icon map per notification type ───────────────────────────────────────────
const TYPE_META = {
  assignment:  { icon: FileText,     color: 'bg-blue-100 text-blue-600',   label: 'Assignment' },
  quiz:        { icon: BookOpen,     color: 'bg-purple-100 text-purple-600', label: 'Quiz' },
  material:    { icon: FolderOpen,   color: 'bg-emerald-100 text-emerald-600', label: 'Material' },
  announcement:{ icon: Megaphone,    color: 'bg-amber-100 text-amber-600', label: 'Announcement' },
  submission:  { icon: ClipboardList,color: 'bg-rose-100 text-rose-600',   label: 'Submission' },
};

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

const TeacherNotificationBell = () => {
  const { user } = useAuth();
  const [open, setOpen]               = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading]         = useState(false);
  const dropdownRef                   = useRef(null);
  const socketRef                     = useRef(null);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  // ── Fetch notifications from REST API ───────────────────────────────────────
  const fetchNotifications = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/notifications`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('authToken')}` },
      });
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setNotifications(data);
    } catch (err) {
      console.error('Fetch notifications error:', err.message);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  // ── Socket.IO: join personal room & listen for real-time pushes ─────────────
  useEffect(() => {
    if (!user?.id) return;

    const socket = io(SOCKET_URL, { transports: ['websocket'] });
    socketRef.current = socket;

    socket.emit('join_user_room', user.id);

    socket.on('new_notification', (notif) => {
      setNotifications((prev) => [notif, ...prev]);
    });

    return () => socket.disconnect();
  }, [user?.id]);

  // ── Initial fetch ────────────────────────────────────────────────────────────
  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // ── Click-outside closes dropdown ────────────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // ── Mark a single notification as read ─────────────────────────────────────
  const markAsRead = async (id) => {
    try {
      await fetch(`${API_BASE}/notifications/${id}/read`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${localStorage.getItem('authToken')}` },
      });
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch (err) {
      console.error('Mark read error:', err.message);
    }
  };

  // ── Mark ALL as read ────────────────────────────────────────────────────────
  const markAllRead = async () => {
    try {
      await fetch(`${API_BASE}/notifications/mark-all-read`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${localStorage.getItem('authToken')}` },
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      console.error('Mark all read error:', err.message);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* ─── Bell Button ─────────────────────────────────────────────────── */}
      <button
        id="teacher-notification-bell"
        onClick={() => setOpen((o) => !o)}
        className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/60 flex items-center justify-center relative hover:bg-white/80 transition-colors focus:outline-none focus:ring-2 focus:ring-white/50"
        aria-label="Notifications"
      >
        <Bell size={18} className="text-gray-700 sm:w-5 sm:h-5" />

        {/* Unread badge */}
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 shadow-md animate-bounce">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* ─── Dropdown Popover ─────────────────────────────────────────────── */}
      {open && (
        <div
          id="teacher-notification-dropdown"
          className="absolute right-0 top-[calc(100%+10px)] w-[340px] sm:w-[380px] bg-white rounded-2xl shadow-2xl border border-slate-100 z-[999] overflow-hidden"
          style={{ maxHeight: '520px' }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
            <div className="flex items-center gap-2">
              <Bell size={15} className="text-slate-500" />
              <h3 className="text-sm font-bold text-slate-800">Notifications</h3>
              {unreadCount > 0 && (
                <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {unreadCount} new
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  onClick={markAllRead}
                  className="flex items-center gap-1 text-[11px] text-blue-600 hover:text-blue-800 font-medium transition-colors px-2 py-1 rounded-lg hover:bg-blue-50"
                  title="Mark all as read"
                >
                  <CheckCheck size={13} />
                  All read
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {/* List */}
          <div className="overflow-y-auto" style={{ maxHeight: '420px' }}>
            {loading ? (
              <div className="py-10 flex flex-col items-center gap-2 text-slate-400">
                <div className="w-6 h-6 border-2 border-slate-200 border-t-blue-500 rounded-full animate-spin" />
                <span className="text-xs">Loading…</span>
              </div>
            ) : notifications.length === 0 ? (
              <div className="py-12 flex flex-col items-center gap-3 text-slate-400">
                <Bell size={32} className="opacity-30" />
                <p className="text-sm font-medium">You're all caught up!</p>
                <p className="text-xs">No notifications yet.</p>
              </div>
            ) : (
              notifications.map((n) => {
                const meta = TYPE_META[n.type] || TYPE_META.assignment;
                const Icon = meta.icon;
                return (
                  <div
                    key={n._id}
                    onClick={() => markAsRead(n._id)}
                    className={`flex gap-3 px-4 py-3.5 cursor-pointer transition-colors border-b border-slate-50 last:border-b-0
                      ${n.isRead
                        ? 'bg-white hover:bg-slate-50'
                        : 'bg-blue-50/60 hover:bg-blue-50'
                      }`}
                  >
                    {/* Icon pill */}
                    <div className={`flex-shrink-0 w-9 h-9 rounded-xl flex items-center justify-center ${meta.color}`}>
                      <Icon size={16} />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm leading-snug ${n.isRead ? 'text-slate-600' : 'text-slate-900 font-semibold'}`}>
                        {n.title}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed line-clamp-2">
                        {n.message}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-1">{timeAgo(n.createdAt)}</p>
                    </div>

                    {/* Unread dot */}
                    {!n.isRead && (
                      <div className="flex-shrink-0 w-2 h-2 bg-blue-500 rounded-full mt-1.5 self-start" />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherNotificationBell;
