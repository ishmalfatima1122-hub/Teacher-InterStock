import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import TextField from '../components/TextField'
import { dummyAnnouncements } from '../utils/teacherDummyData'
import BackButton from '../components/BackButton'
import { Info, Trash2 } from 'lucide-react'

const TeacherAnnouncementsPage = () => {
  const navigate = useNavigate()
  const [announcements, setAnnouncements] = useState(dummyAnnouncements)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    priority: 'medium',
  })

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const newAnnouncement = {
      id: `ann-${Date.now()}`,
      ...formData,
      date: new Date().toISOString().split('T')[0],
    }
    setAnnouncements([newAnnouncement, ...announcements])
    setFormData({ title: '', message: '', priority: 'medium' })
    setShowForm(false)
  }

  const handleDelete = (id) => {
    setAnnouncements(announcements.filter(a => a.id !== id))
  }

  const getPriorityColor = (priority) => {
    if (priority === 'high') return { bg: 'bg-red-100', border: 'border-red-300', text: 'text-red-700', badge: 'High' }
    if (priority === 'medium') return { bg: 'bg-yellow-100', border: 'border-yellow-300', text: 'text-yellow-700', badge: 'Medium' }
    return { bg: 'bg-green-100', border: 'border-green-300', text: 'text-green-700', badge: 'Low' }
  }


  return (
    <div className="min-h-screen bg-background-light pb-24">
      {/* Header */}
      <div className="bg-gradient-to-r from-rose-600 to-rose-700 text-white px-6 py-8">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div>
            <BackButton to="/teacher-dashboard" />
            <h1 className="text-3xl font-bold">Send Announcements</h1>
            <p className="text-rose-100">Communicate important updates to your students</p>
          </div>

        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Create Announcement Form */}
        <div className="bg-blue-100 p-6 rounded-lg shadow-md mb-8">
          <h2 className="text-xl font-semibold text-black mb-4">Create New Announcement</h2>
          <form onSubmit={handleSubmit} className="space-y-6">
            <TextField
              label="Announcement Title"
              name="title"
              placeholder="e.g., Important Notice About Next Week's Classes"
              value={formData.title}
              onChange={handleChange}
              required
            />

            <div>
              <label className="block text-sm font-medium mb-2">Message</label>
              <textarea
                name="message"
                placeholder="Type your announcement message here..."
                value={formData.message}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                rows="6"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Priority Level</label>
              <select
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg flex items-start gap-2">
              <Info className="w-4 h-4 text-blue-700 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-blue-700">
                This announcement will be sent to all students in your class immediately.
              </p>
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                className="bg-blue-500 text-black px-6 py-2 rounded-lg hover:bg-blue-600 hover:text-white transition"
              >
                Create Announcement
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormData({ title: '', message: '', priority: 'medium' })
                }}
                className="bg-red-500 text-black px-6 py-2 rounded-lg hover:bg-red-600 hover:text-white transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled
                className="bg-gray-300 text-gray-500 px-6 py-2 rounded-lg cursor-not-allowed"
              >
                Schedule
              </button>
              <button
                type="button"
                disabled
                className="bg-gray-300 text-gray-500 px-6 py-2 rounded-lg cursor-not-allowed"
              >
                Add Attachment
              </button>
            </div>
          </form>
        </div>

        {/* Announcements List */}
        <div>
          <h2 className="text-2xl font-bold mb-6">Recent Announcements</h2>
          {announcements.length === 0 ? (
            <div className="card p-8 text-center">
              <p className="text-text-secondary-light mb-4">No announcements yet</p>
              <Button onClick={() => setShowForm(true)}>Send Your First Announcement</Button>
            </div>
          ) : (
            <div className="space-y-4">
              {announcements.map((announcement) => {
                const priority = getPriorityColor(announcement.priority)
                return (
                  <div key={announcement.id} className={`card p-6 border-l-4 border-rose-400 ${priority.bg}`}>
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <span className="text-xl">{priority.badge}</span>
                          <h3 className="text-xl font-bold">{announcement.title}</h3>
                        </div>
                        <p className="text-gray-700 mb-3 leading-relaxed">{announcement.message}</p>
                        <div className="flex gap-6 text-sm">
                          <span className="text-text-secondary-light">
                            Sent: <strong>{announcement.date}</strong>
                          </span>
                          <span className={`font-medium capitalize ${priority.text}`}>
                            {announcement.priority} Priority
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleDelete(announcement.id)}
                        className="p-2 bg-red-100 text-red-600 rounded hover:bg-red-200 transition"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Statistics */}
        {announcements.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            <div className="card p-6 text-center">
              <div className="text-2xl font-bold text-rose-600">{announcements.length}</div>
              <p className="text-sm text-text-secondary-light font-Arial">Total Announcements</p>
            </div>
            <div className="card p-6 text-center">
              <div className="text-2xl font-bold text-red-600">
                {announcements.filter(a => a.priority === 'high').length}
              </div>
              <p className="text-sm text-text-secondary-light font-Arial">High Priority</p>
            </div>
            <div className="card p-6 text-center">
              <div className="text-2xl font-bold text-blue-600">7</div>
              <p className="text-sm text-text-secondary-light font-Arial">Students Notified</p>
            </div>
          </div>
        )}


      </div>
    </div>
  )
}

export default TeacherAnnouncementsPage
