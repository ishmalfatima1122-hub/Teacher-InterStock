import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Button from '../components/Button'
import TextField from '../components/TextField'
import BackButton from '../components/BackButton'
import authFetch from '../utils/authFetch'
import {
  fileToBase64,
  openBase64InNewTab,
  downloadBase64File,
  formatFileSize,
  isAcceptedFileType,
  ACCEPTED_FILE_TYPES,
  MAX_FILE_SIZE_LABEL,
} from '../utils/fileUtils'
import { Upload, Eye, Download, Trash2, FileText, AlertCircle } from 'lucide-react'

const API_BASE = 'http://localhost:5000/api'

const TeacherUploadAssignmentsPage = () => {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [assignments, setAssignments] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({ title: '', description: '', dueDate: '' })
  const [file, setFile] = useState(null)
  const [fileError, setFileError] = useState('')
  const [uploadProgress, setUploadProgress] = useState(0)

  useEffect(() => {
    if (!user?.id) return
    fetchAssignments()
  }, [user])

  const fetchAssignments = async () => {
    try {
      setLoading(true)
      const res = await fetch(`${API_BASE}/assignments?teacher=${user.id}`)
      if (!res.ok) throw new Error()
      setAssignments(await res.json())
    } catch {
      setError('Failed to load assignments. Is the server running?')
    } finally {
      setLoading(false)
    }
  }

  const handleFileSelect = (e) => {
    setFileError('')
    const selected = e.target.files[0]
    if (!selected) return
    if (!isAcceptedFileType(selected)) {
      setFileError('Only PDF or image files are allowed.')
      return
    }
    if (selected.size > 3.5 * 1024 * 1024) {
      setFileError(`File too large. Maximum size is ${MAX_FILE_SIZE_LABEL}.`)
      return
    }
    setFile(selected)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.title || !formData.description || !formData.dueDate) {
      setError('Please fill all fields')
      return
    }
    if (!file) {
      setFileError('Please select a PDF or image file to attach.')
      return
    }

    setSaving(true)
    setError('')
    setUploadProgress(10)

    try {
      // Convert file to base64
      const base64Data = await fileToBase64(file)
      setUploadProgress(60)

      const res = await authFetch(`${API_BASE}/assignments`, {
        method: 'POST',
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
          dueDate: formData.dueDate,
          teacher: user.id,
          fileName: file.name,
          fileType: file.type,
          content: base64Data,   // ← base64 stored in content field
        }),
      })

      setUploadProgress(90)
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Failed to create assignment')
      }

      const data = await res.json()
      setAssignments((prev) => [data.assignment, ...prev])
      setFormData({ title: '', description: '', dueDate: '' })
      setFile(null)
      setShowForm(false)
      setUploadProgress(0)
    } catch (err) {
      setError(err.message)
      setUploadProgress(0)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this assignment?')) return
    try {
      await authFetch(`${API_BASE}/assignments/${id}`, { method: 'DELETE' })
      setAssignments((prev) => prev.filter((a) => a._id !== id))
    } catch {
      alert('Failed to delete assignment.')
    }
  }

  const formatDate = (d) => d ? new Date(d).toISOString().split('T')[0] : ''

  return (
    <div className="min-h-screen bg-background-light pb-24">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary to-primary-dark text-white px-6 py-8">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div>
            <BackButton to="/teacher-dashboard" />
            <h1 className="text-3xl font-bold mt-2">Upload Assignments</h1>
            <p className="text-blue-100 text-sm">Files stored as base64 · Max {MAX_FILE_SIZE_LABEL} per file</p>
          </div>
          <Button onClick={() => { setShowForm(!showForm); setError(''); setFileError('') }}>
            {showForm ? 'Cancel' : '+ New Assignment'}
          </Button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg mb-6 flex items-center gap-2">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        {/* ── Create Form ── */}
        {showForm && (
          <div className="bg-purple-50 border border-purple-200 p-6 rounded-2xl shadow-sm mb-8">
            <h2 className="text-xl font-bold text-gray-800 mb-5">New Assignment</h2>
            <form onSubmit={handleSubmit} className="space-y-5">
              <TextField
                label="Assignment Title"
                name="title"
                placeholder="e.g., Stock Market Analysis Report"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
              />
              <div>
                <label className="block text-sm font-medium mb-2">Description</label>
                <textarea
                  name="description"
                  placeholder="Describe the assignment..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                  rows={3}
                  required
                />
              </div>
              <TextField
                label="Due Date"
                name="dueDate"
                type="date"
                value={formData.dueDate}
                onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                required
              />

              {/* File Upload Zone */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Attach PDF or Image <span className="text-gray-400 font-normal">(max {MAX_FILE_SIZE_LABEL})</span>
                </label>
                <label className="cursor-pointer block">
                  <div className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${fileError ? 'border-red-400 bg-red-50' : file ? 'border-green-400 bg-green-50' : 'border-gray-300 hover:border-primary bg-gray-50'}`}>
                    <Upload className={`mx-auto mb-2 ${file ? 'text-green-500' : 'text-gray-400'}`} size={32} />
                    {file ? (
                      <div>
                        <p className="font-semibold text-green-700">{file.name}</p>
                        <p className="text-sm text-green-600">{formatFileSize(file.size)}</p>
                      </div>
                    ) : (
                      <div>
                        <p className="font-medium text-gray-600">Click to select file</p>
                        <p className="text-xs text-gray-400 mt-1">PDF or Image only · Max {MAX_FILE_SIZE_LABEL}</p>
                      </div>
                    )}
                  </div>
                  <input type="file" accept={ACCEPTED_FILE_TYPES} onChange={handleFileSelect} className="hidden" />
                </label>
                {fileError && <p className="text-red-500 text-sm mt-1 flex items-center gap-1"><AlertCircle size={14} />{fileError}</p>}
              </div>

              {/* Upload progress bar */}
              {uploadProgress > 0 && (
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-primary h-2 rounded-full transition-all" style={{ width: `${uploadProgress}%` }} />
                </div>
              )}

              <div className="flex gap-3">
                <button type="submit" disabled={saving} className="bg-primary text-white px-6 py-2.5 rounded-xl hover:bg-primary-dark transition disabled:opacity-50 flex items-center gap-2">
                  <Upload size={16} /> {saving ? 'Uploading...' : 'Create Assignment'}
                </button>
                <button type="button" onClick={() => { setShowForm(false); setFile(null); setFileError('') }} className="bg-gray-200 text-gray-700 px-6 py-2.5 rounded-xl hover:bg-gray-300 transition">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ── Assignments List ── */}
        <h2 className="text-2xl font-bold mb-6">Your Assignments</h2>
        {loading ? (
          <div className="card p-8 text-center text-text-secondary-light">Loading assignments...</div>
        ) : assignments.length === 0 ? (
          <div className="card p-8 text-center">
            <FileText size={40} className="mx-auto mb-3 text-gray-300" />
            <p className="text-text-secondary-light mb-4">No assignments yet</p>
            <Button onClick={() => setShowForm(true)}>Create Your First Assignment</Button>
          </div>
        ) : (
          <div className="space-y-4">
            {assignments.map((assignment) => (
              <div key={assignment._id} className="card p-6 border-l-4 border-l-primary">
                <div className="flex justify-between items-start gap-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold mb-1">{assignment.title}</h3>
                    <p className="text-text-secondary-light text-sm mb-3">{assignment.description}</p>
                    <div className="flex items-center gap-4 text-sm text-gray-500 flex-wrap">
                      <span>Due: <strong>{formatDate(assignment.dueDate)}</strong></span>
                      {assignment.fileName && (
                        <span className="flex items-center gap-1">
                          <FileText size={14} className="text-primary" />
                          <strong>{assignment.fileName}</strong>
                          {assignment.fileType && (
                            <span className="text-xs bg-gray-100 px-1.5 py-0.5 rounded uppercase">
                              {assignment.fileType.split('/')[1] || assignment.fileType}
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2 flex-shrink-0 flex-wrap justify-end">
                    {/* Preview / Download */}
                    {assignment.content && (
                      <>
                        <button
                          onClick={() => openBase64InNewTab(assignment.content)}
                          className="px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition text-sm flex items-center gap-1"
                          title="Preview file"
                        >
                          <Eye size={15} /> Preview
                        </button>
                        <button
                          onClick={() => downloadBase64File(assignment.content, assignment.fileName)}
                          className="px-3 py-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition text-sm flex items-center gap-1"
                          title="Download file"
                        >
                          <Download size={15} /> Download
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => navigate('/teacher-check-submissions')}
                      className="px-3 py-2 bg-purple-50 text-purple-600 rounded-lg hover:bg-purple-100 transition text-sm"
                    >
                      Submissions
                    </button>
                    <button
                      onClick={() => handleDelete(assignment._id)}
                      className="px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition text-sm flex items-center gap-1"
                    >
                      <Trash2 size={15} /> Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default TeacherUploadAssignmentsPage
