import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import TeacherNotificationBell from '../components/TeacherNotificationBell';
import { Bell, Menu, X, Settings, LogOut, User } from 'lucide-react'
import { dummySubmissions, dummyChatrooms } from '../utils/teacherDummyData';
import {
  Users, FileText, Clock, BookOpen, Upload, ClipboardList,
  FolderOpen, MessageSquare, Eye, CheckSquare, TrendingUp,
  Megaphone, Home, UserCircle, Power
} from 'lucide-react';

const TeacherDashboardPage = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth(); // Assuming logout exists in your context
  const teacherName = user?.name || 'Teacher';

  const stats = [
    { label: 'Total Students', value: 100, icon: Users, color: 'text-blue-600' },
    { label: 'Active Assignments', value: 5, icon: FileText, color: 'text-emerald-600' },
    { label: 'Pending Reviews', value: 10, icon: Clock, color: 'text-amber-600' },
    { label: 'Total Quizzes', value: 8, icon: BookOpen, color: 'text-purple-600' },
  ];

  const menuItems = [
    { title: 'Assignments', icon: Upload, description: 'Manage tasks', path: '/teacher-upload-assignments' },
    { title: 'Quizzes', icon: ClipboardList, description: 'Create tests', path: '/teacher-upload-quizzes' },
    { title: 'Materials', icon: FolderOpen, description: 'Study guides', path: '/teacher-upload-materials' },
    { title: 'Chatrooms', icon: MessageSquare, description: 'Manage groups', path: '/teacher-create-chatrooms' },
    { title: 'Monitoring', icon: Eye, description: 'Watch activity', path: '/teacher-monitor-chat' },
    { title: 'Submissions', icon: CheckSquare, description: 'Grade work', path: '/teacher-check-submissions' },
    { title: 'Performance', icon: TrendingUp, description: 'Trading stats', path: '/teacher-performance' },
    { title: 'Announcements', icon: Megaphone, description: 'Blast updates', path: '/teacher-announcements' },
  ];

  const handleLogout = () => {
    // logout(); // Call your auth logout function
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      {/* Header */}

      <header className="sticky top-4 z-50 mx-4 sm:mx-6 mt-4 sm:mt-6 bg-[#C4A484] text-white px-4 sm:px-6 py-4 sm:py-5 rounded-2xl sm:rounded-3xl shadow-lg flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold text-white">Hello, {teacherName}</h1>
          {/* Changed text-blue-100 to text-white/90 for a clean, consistent white look */}
          <p className="text-xs text-white/90 font-medium uppercase tracking-wider">Teacher Dashboard</p>
        </div>

        {/* --- Added a flex wrapper around the buttons with a gap --- */}
        <div className="flex items-center gap-3 sm:gap-4">
          <TeacherNotificationBell />

          <button
            onClick={handleLogout}
            className="flex items-center justify-center p-2.5 rounded-full border border-white/30 text-white transition-all hover:bg-white hover:text-black active:bg-white active:text-black active:scale-95"
            title="Sign Out"
          >
            <Power className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-8">

        {/* Stats Grid */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat, i) => (
            <div key={i} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
              <div className={`p-3 rounded-lg bg-slate-50 ${stat.color}`}>
                <stat.icon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                <p className="text-sm text-slate-500">{stat.label}</p>
              </div>
            </div>
          ))}
        </section>

        {/* Quick Actions */}
        <section>
          <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <span className="w-1 h-6 bg-blue-600 rounded-full"></span>
            Management Console
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {menuItems.map((item, i) => (
              <button
                key={i}
                onClick={() => navigate(item.path)}
                className="group bg-white p-5 text-left rounded-xl border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all flex flex-col gap-3"
              >
                <item.icon className="w-6 h-6 text-slate-400 group-hover:text-blue-600 transition-colors" />
                <div>
                  <h3 className="font-bold text-slate-800 group-hover:text-blue-700">{item.title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{item.description}</p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Tables/Activity Section */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Submissions */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-bold text-slate-800">Recent Submissions</h3>
              <CheckSquare className="w-4 h-4 text-slate-400" />
            </div>
            <div className="divide-y divide-slate-100">
              {dummySubmissions.slice(0, 4).map((sub) => (
                <div key={sub.id} className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{sub.studentName}</p>
                    <p className="text-xs text-slate-500">{sub.title}</p>
                  </div>
                  <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-full ${sub.status === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                    }`}>
                    {sub.status}
                  </span>
                </div>
              ))}
            </div>
            <div className="p-3">
              <Button variant="secondary" className="w-full text-sm py-2" onClick={() => navigate('/teacher-check-submissions')}>
                View All Records
              </Button>
            </div>
          </div>

          {/* Chatrooms */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-bold text-slate-800">Active Chatrooms</h3>
              <MessageSquare className="w-4 h-4 text-slate-400" />
            </div>
            <div className="divide-y divide-slate-100">
              {dummyChatrooms.slice(0, 4).map((room) => (
                <div key={room.id} className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{room.name}</p>
                    <p className="text-xs text-slate-500">{room.members} members • {room.messagesCount} new</p>
                  </div>
                  <span className="text-[10px] font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded">
                    {room.lastActivity}
                  </span>
                </div>
              ))}
            </div>
            <div className="p-3">
              <Button variant="secondary" className="w-full text-sm py-2" onClick={() => navigate('/teacher-monitor-chat')}>
                Monitor Live Chat
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-lg border-t border-slate-200 p-3 flex justify-around items-center shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
        <button
          onClick={() => navigate('/teacher-dashboard')}
          className="flex flex-col items-center gap-1 text-blue-600 transition-transform active:scale-90"
        >
          <Home className="w-6 h-6" />
          <span className="text-[10px] font-bold uppercase tracking-tighter">Home</span>
        </button>
        <button
          onClick={() => navigate('/teacher-edit-profile')}
          className="flex flex-col items-center gap-1 text-slate-400 hover:text-slate-600 transition-transform active:scale-90"
        >
          <UserCircle className="w-6 h-6" />
          <span className="text-[10px] font-bold uppercase tracking-tighter text-slate-500">Profile</span>
        </button>
      </nav>
    </div>
  );
};

export default TeacherDashboardPage;