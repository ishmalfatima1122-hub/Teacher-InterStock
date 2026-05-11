import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import {
  Bell, CheckCheck, FileText, BookOpen, FolderOpen,
  Megaphone, ClipboardList, ArrowLeft, RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const API_BASE   = 'http://localhost:5000/api';
const SOCKET_URL = 'http://localhost:5000';

const TYPE_META = {
  assignment:   { icon: FileText,      color: 'bg-blue-100 text-blue-600',    label: 'Assignment',   badge: 'bg-blue-100 text-blue-700' },
  quiz:         { icon: BookOpen,      color: 'bg-purple-100 text-purple-600', label: 'Quiz',         badge: 'bg-purple-100 text-purple-700' },
  material:     { icon: FolderOpen,    color: 'bg-emerald-100 text-emerald-600', label: 'Material',   badge: 'bg-emerald-100 text-emerald-700' },
  announcement: { icon: Megaphone,     color: 'bg-amber-100 text-amber-600',  label: 'Announcement', badge: 'bg-amber-100 text-amber-700' },
  submission:   { icon: ClipboardList, color: 'bg-rose-100 text-rose-600',    label: 'Submission',   badge: 'bg-rose-100 text-rose-700' },
};

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'Just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'Yesterday' : `${d} days ago`;
}

const StudentNotificationsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [filter, setFilter]     = useState('all'); // 'all' | 'unread'

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const displayed   = filter === 'unread'
    ? notifications.filter((n) => !n.isRead)
    : notifications;

  // ── Fetch all notifications ───────────────────────────────────────────────
  const fetchNotifications = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/notifications`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('authToken')}` },
      });
      if (!res.ok) throw new Error('Failed');
      setNotifications(await res.json());
    } catch (err) {
      console.error('Fetch notifications:', err.message);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  // ── Socket.IO real-time push ──────────────────────────────────────────────
  useEffect(() => {
    if (!user?.id) return;
    const socket = io(SOCKET_URL, { transports: ['websocket'] });
    socket.emit('join_user_room', user.id);
    socket.on('new_notification', (notif) => {
      setNotifications((prev) => [notif, ...prev]);
    });
    return () => socket.disconnect();
  }, [user?.id]);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);

  // ── Mark single as read ───────────────────────────────────────────────────
  const markAsRead = async (id) => {
    try {
      await fetch(`${API_BASE}/notifications/${id}/read`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${localStorage.getItem('authToken')}` },
      });
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch (err) { console.error(err); }
  };

  // ── Mark all as read ──────────────────────────────────────────────────────
  const markAllRead = async () => {
    try {
      await fetch(`${API_BASE}/notifications/mark-all-read`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${localStorage.getItem('authToken')}` },
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) { console.error(err); }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 pb-10">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-lg border-b border-slate-200 px-4 sm:px-6 py-4">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="w-9 h-9 rounded-xl flex items-center justify-center bg-slate-100 hover:bg-slate-200 transition-colors text-slate-600"
          >
            <ArrowLeft size={18} />
          </button>

          <div className="flex-1">
            <h1 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Bell size={16} className="text-blue-600" />
              Notifications
              {unreadCount > 0 && (
                <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {unreadCount}
                </span>
              )}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {notifications.length} total notification{notifications.length !== 1 ? 's' : ''}
            </p>
          </div>

          <button
            onClick={fetchNotifications}
            className="w-9 h-9 rounded-xl flex items-center justify-center bg-slate-100 hover:bg-slate-200 transition-colors text-slate-600"
            title="Refresh"
          >
            <RefreshCw size={15} />
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 pt-4 space-y-4">

        {/* ── Filter Tabs ─────────────────────────────────────────────────── */}
        <div className="flex items-center gap-2">
          {['all', 'unread'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold capitalize transition-all ${
                filter === f
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-blue-300'
              }`}
            >
              {f === 'unread' ? `Unread (${unreadCount})` : 'All'}
            </button>
          ))}

          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="ml-auto flex items-center gap-1.5 text-xs text-blue-600 font-semibold hover:text-blue-800 transition-colors"
            >
              <CheckCheck size={14} />
              Mark all read
            </button>
          )}
        </div>

        {/* ── Notification List ───────────────────────────────────────────── */}
        {loading ? (
          <div className="flex flex-col items-center gap-3 py-20 text-slate-400">
            <div className="w-8 h-8 border-2 border-slate-200 border-t-blue-500 rounded-full animate-spin" />
            <p className="text-sm">Loading notifications…</p>
          </div>
        ) : displayed.length === 0 ? (
          <div className="flex flex-col items-center gap-4 py-20 text-center">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center">
              <Bell size={28} className="text-slate-300" />
            </div>
            <p className="font-semibold text-slate-600">
              {filter === 'unread' ? 'No unread notifications' : "You're all caught up!"}
            </p>
            <p className="text-sm text-slate-400">
              {filter === 'unread'
                ? 'Switch to "All" to see past notifications.'
                : 'New content from your teacher will appear here.'}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {displayed.map((n) => {
              const meta = TYPE_META[n.type] || TYPE_META.assignment;
              const Icon = meta.icon;
              return (
                <div
                  key={n._id}
                  onClick={() => markAsRead(n._id)}
                  className={`group flex gap-4 p-4 rounded-2xl border cursor-pointer transition-all
                    ${n.isRead
                      ? 'bg-white border-slate-100 hover:border-slate-200 hover:shadow-sm'
                      : 'bg-white border-blue-200 shadow-sm shadow-blue-50 hover:shadow-md'
                    }`}
                >
                  {/* Icon */}
                  <div className={`flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center ${meta.color}`}>
                    <Icon size={20} />
                  </div>

                  {/* Body */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${meta.badge}`}>
                        {meta.label}
                      </span>
                      {!n.isRead && (
                        <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                          New
                        </span>
                      )}
                    </div>

                    <p className={`mt-1 text-sm leading-snug ${n.isRead ? 'text-slate-600' : 'text-slate-900 font-semibold'}`}>
                      {n.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                      {n.message}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1.5 font-medium">
                      {timeAgo(n.createdAt)}
                    </p>
                  </div>

                  {/* Unread indicator */}
                  {!n.isRead && (
                    <div className="flex-shrink-0 w-2.5 h-2.5 bg-blue-500 rounded-full mt-1.5" />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

export default StudentNotificationsPage;
