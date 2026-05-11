import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import BackButton from '../components/BackButton'
import Button from '../components/Button'
import TextField from '../components/TextField'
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
import { Upload, Eye, Download, Trash2, BookMarked, AlertCircle } from 'lucide-react'

const API_BASE = 'http://localhost:5000/api'

const FILE_TYPE_ICON = {
  pdf: '📄',
  image: '🖼️',
  video: '🎬',
  presentation: '📊',
  text: '📝',
}

const TeacherUploadStudyMaterialsPage = () => {
  const { user } = useAuth()

  const [materials, setMaterials] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({ title: '', type: 'pdf' })
  const [file, setFile] = useState(null)
  const [fileError, setFileError] = useState('')
  const [uploadProgress, setUploadProgress] = useState(0)

  useEffect(() => {
    if (!user?.id) return
    fetchMaterials()
  }, [user])

  const fetchMaterials = async () => {
    try {
      setLoading(true)
      const res = await fetch(`${API_BASE}/study-materials?teacher=${user.id}`)
      if (!res.ok) throw new Error()
      setMaterials(await res.json())
    } catch {
      setError('Failed to load materials. Is the server running?')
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
    // Auto-detect type
    if (selected.type === 'application/pdf') setFormData((p) => ({ ...p, type: 'pdf' }))
    else if (selected.type.startsWith('image/')) setFormData((p) => ({ ...p, type: 'image' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.title) {
      setError('Please enter a title')
      return
    }
    if (!file) {
      setFileError('Please select a PDF or image file.')
      return
    }

    setSaving(true)
    setError('')
    setUploadProgress(10)

    try {
      const base64Data = await fileToBase64(file)
      setUploadProgress(60)

      const res = await authFetch(`${API_BASE}/study-materials`, {
        method: 'POST',
        body: JSON.stringify({
          title: formData.title,
          teacher: user.id,
          fileType: formData.type,
          filePath: file.name,        // store filename in filePath
          content: base64Data,         // store base64 in content
          description: `${file.name} · ${formatFileSize(file.size)}`,
        }),
      })

      setUploadProgress(90)
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Failed to upload material')
      }

      const data = await res.json()
      setMaterials((prev) => [data.material, ...prev])
      setFormData({ title: '', type: 'pdf' })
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
    if (!window.confirm('Delete this material?')) return
    try {
      await authFetch(`${API_BASE}/study-materials/${id}`, { method: 'DELETE' })
      setMaterials((prev) => prev.filter((m) => m._id !== id))
    } catch {
      alert('Failed to delete material.')
    }
  }

  const formatDate = (d) => d ? new Date(d).toISOString().split('T')[0] : ''

  return (
    <div className="min-h-screen bg-background-light pb-24">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-600 to-green-700 text-white px-6 py-8">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div>
            <BackButton to="/teacher-dashboard" />
            <h1 className="text-3xl font-bold mt-2">Upload Study Materials</h1>
            <p className="text-green-100 text-sm">Files stored as base64 · Max {MAX_FILE_SIZE_LABEL} per file</p>
          </div>
          <Button onClick={() => { setShowForm(!showForm); setError(''); setFileError('') }} className="text-green-600">
            {showForm ? 'Cancel' : '+ Upload Material'}
          </Button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg mb-6 flex items-center gap-2">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        {/* ── Upload Form ── */}
        {showForm && (
          <div className="bg-green-50 border border-green-200 p-6 rounded-2xl shadow-sm mb-8">
            <h2 className="text-xl font-bold text-gray-800 mb-5">New Study Material</h2>
            <form onSubmit={handleSubmit} className="space-y-5">
              <TextField
                label="Material Title"
                name="title"
                placeholder="e.g., Introduction to Stock Market"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
              />

              <div>
                <label className="block text-sm font-medium mb-2">Material Type</label>
                <select
                  name="type"
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                >
                  <option value="pdf">PDF Document</option>
                  <option value="image">Image</option>
                  <option value="presentation">Presentation</option>
                  <option value="text">Text File</option>
                </select>
              </div>

              {/* File Upload Zone */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Upload File <span className="text-gray-400 font-normal">(PDF or image · max {MAX_FILE_SIZE_LABEL})</span>
                </label>
                <label className="cursor-pointer block">
                  <div className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${fileError ? 'border-red-400 bg-red-50' : file ? 'border-green-400 bg-green-50' : 'border-gray-300 hover:border-green-400 bg-gray-50'}`}>
                    <Upload className={`mx-auto mb-2 ${file ? 'text-green-500' : 'text-gray-400'}`} size={36} />
                    {file ? (
                      <div>
                        <p className="font-semibold text-green-700">{file.name}</p>
                        <p className="text-sm text-green-600">{formatFileSize(file.size)}</p>
                        <p className="text-xs text-green-500 mt-1">✓ Ready to upload</p>
                      </div>
                    ) : (
                      <div>
                        <p className="font-medium text-gray-600">Click to select or drag & drop</p>
                        <p className="text-xs text-gray-400 mt-1">PDF or Image only · Max {MAX_FILE_SIZE_LABEL}</p>
                      </div>
                    )}
                  </div>
                  <input type="file" accept={ACCEPTED_FILE_TYPES} onChange={handleFileSelect} className="hidden" />
                </label>
                {fileError && <p className="text-red-500 text-sm mt-1 flex items-center gap-1"><AlertCircle size={14} />{fileError}</p>}
              </div>

              {uploadProgress > 0 && (
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-green-500 h-2 rounded-full transition-all" style={{ width: `${uploadProgress}%` }} />
                </div>
              )}

              <div className="flex gap-3">
                <button type="submit" disabled={saving} className="bg-green-600 text-white px-6 py-2.5 rounded-xl hover:bg-green-700 transition disabled:opacity-50 flex items-center gap-2">
                  <Upload size={16} /> {saving ? 'Uploading...' : 'Upload Material'}
                </button>
                <button type="button" onClick={() => { setShowForm(false); setFile(null); setFileError('') }} className="bg-gray-200 text-gray-700 px-6 py-2.5 rounded-xl hover:bg-gray-300 transition">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ── Materials List ── */}
        <h2 className="text-2xl font-bold mb-6">Study Materials</h2>

        {loading ? (
          <div className="card p-8 text-center text-text-secondary-light">Loading materials...</div>
        ) : materials.length === 0 ? (
          <div className="card p-8 text-center">
            <BookMarked size={40} className="mx-auto mb-3 text-gray-300" />
            <p className="text-text-secondary-light mb-4">No materials uploaded yet</p>
            <Button onClick={() => setShowForm(true)}>Upload Your First Material</Button>
          </div>
        ) : (
          <div className="space-y-3">
            {materials.map((material) => (
              <div key={material._id} className="card p-5 border-l-4 border-l-green-500">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="text-3xl flex-shrink-0">
                      {FILE_TYPE_ICON[material.fileType] || '📁'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-lg truncate">{material.title}</h3>
                      <p className="text-sm text-text-secondary-light">
                        {material.filePath && <span className="mr-2">📎 {material.filePath}</span>}
                        Uploaded: {formatDate(material.createdAt)}
                      </p>
                      {material.description && (
                        <p className="text-xs text-gray-400 mt-0.5">{material.description}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2 flex-shrink-0 flex-wrap justify-end">
                    {material.content && (
                      <>
                        <button
                          onClick={() => openBase64InNewTab(material.content)}
                          className="px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition text-sm flex items-center gap-1"
                        >
                          <Eye size={15} /> Preview
                        </button>
                        <button
                          onClick={() => downloadBase64File(material.content, material.filePath || material.title)}
                          className="px-3 py-2 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition text-sm flex items-center gap-1"
                        >
                          <Download size={15} /> Download
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => handleDelete(material._id)}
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

        {/* Stats */}
        {materials.length > 0 && (
          <div className="grid grid-cols-2 gap-4 mt-8">
            <div className="card p-5 text-center">
              <div className="text-2xl font-bold text-green-600">{materials.length}</div>
              <p className="text-sm text-text-secondary-light mt-1">Materials Uploaded</p>
            </div>
            <div className="card p-5 text-center">
              <div className="text-2xl font-bold text-green-600">
                {materials.filter((m) => m.content).length}
              </div>
              <p className="text-sm text-text-secondary-light mt-1">Files Available to Students</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default TeacherUploadStudyMaterialsPage
