import { useState, useEffect } from 'react'
import { FileText, BarChart2, Clock, CheckCircle, MessageSquare, Star, RefreshCw, Eye, Download } from 'lucide-react'
import BackButton from '../components/BackButton'
import { openBase64InNewTab, downloadBase64File } from '../utils/fileUtils'

const STUDENT_BACKEND = import.meta.env.VITE_STUDENT_BACKEND_URL || 'http://localhost:5001'
const TEACHER_SECRET = import.meta.env.VITE_JWT_SECRET || 'Jawad_InterStock_FYP@2024#xK9mP2qL7nR5!zW3'

const TeacherCheckSubmissionsPage = () => {
  const [submissions, setSubmissions] = useState([])
  const [selectedSubmission, setSelectedSubmission] = useState(null)
  const [gradeInput, setGradeInput] = useState('')
  const [commentInput, setCommentInput] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [loading, setLoading] = useState(true)
  const [grading, setGrading] = useState(false)
  const [error, setError] = useState('')

  // refreshCount triggers a manual re-fetch when the Refresh button is clicked
  const [refreshCount, setRefreshCount] = useState(0)

  // Initial load shows spinner; background refreshes are silent (no loading flash)
  const [initialLoad, setInitialLoad] = useState(true)

  useEffect(() => {
    const fetchSubmissions = async () => {
      try {
        if (initialLoad) setLoading(true)
        const res = await fetch(`${STUDENT_BACKEND}/api/submissions/all`, {
          headers: { 'x-teacher-secret': TEACHER_SECRET },
        })
        const data = await res.json()
        if (data.success) {
          setSubmissions(data.submissions)
          setError('')
        } else {
          setError('Failed to load submissions')
        }
      } catch {
        setError('Could not connect to student backend. Make sure both servers are running.')
      } finally {
        setLoading(false)
        setInitialLoad(false)
      }
    }

    fetchSubmissions()
    const interval = setInterval(fetchSubmissions, 30000)
    return () => clearInterval(interval)
  }, [refreshCount])

  // Fetch the FULL submission (including fileData) only when teacher opens the grading panel
  const openForGrading = async (submission, prefillMarks = false) => {
    try {
      const res = await fetch(
        `${STUDENT_BACKEND}/api/submissions/full/${submission.type}/${submission._id}`,
        { headers: { 'x-teacher-secret': TEACHER_SECRET } }
      )
      const data = await res.json()
      const full = data.success ? { ...submission, ...data.submission } : submission
      setSelectedSubmission(full)
      setGradeInput(prefillMarks ? String(full.marks ?? '') : '')
      setCommentInput(prefillMarks ? (full.feedback || '') : '')
    } catch {
      // Fallback: open without fileData if fetch fails
      setSelectedSubmission(submission)
      setGradeInput(prefillMarks ? String(submission.marks ?? '') : '')
      setCommentInput(prefillMarks ? (submission.feedback || '') : '')
    }
  }

  const handleGradeSubmit = async () => {
    const marksValue = parseFloat(gradeInput)
    if (isNaN(marksValue) || marksValue < 0 || marksValue > 100) {
      alert('Please enter a valid grade (0-100)')
      return
    }

    setGrading(true)
    try {
      const res = await fetch(`${STUDENT_BACKEND}/api/submissions/grade/${selectedSubmission._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-teacher-secret': TEACHER_SECRET,
        },
        body: JSON.stringify({
          type: selectedSubmission.type,
          marks: marksValue,
          feedback: commentInput.trim(),
        }),
      })
      const data = await res.json()
      if (data.success) {
        setSubmissions(prev =>
          prev.map(s => s._id === selectedSubmission._id
            ? { ...s, marks: marksValue, feedback: commentInput.trim(), status: 'graded' }
            : s
          )
        )
        setSelectedSubmission(null)
        setGradeInput('')
        setCommentInput('')
        alert('Grade & feedback submitted successfully!')
      } else {
        alert(data.message || 'Failed to submit grade')
      }
    } catch {
      alert('Failed to submit grade. Check connection.')
    } finally {
      setGrading(false)
    }
  }

  const filteredSubmissions = submissions.filter((sub) => {
    if (filterType === 'all') return true
    return sub.type === filterType
  })

  return (
    <div className="relative z-10 min-h-screen pb-24 bg-gray-50">

      {/* HEADER */}
      <div className="w-full bg-amber-600 px-6 py-10">
        <div className="max-w-5xl mx-auto">
          <BackButton to="/teacher-dashboard" />
          <div className="flex items-center justify-between mt-6">
            <div>
              <h1 className="text-3xl font-bold text-white">View Submissions</h1>
              <p className="text-amber-100">Review, grade and comment on student submissions</p>
            </div>
            <button
              // Trigger the useEffect manually by incrementing the state
              onClick={() => setRefreshCount(c => c + 1)}
              className="flex items-center gap-2 bg-amber-500 text-white px-4 py-2 rounded-lg hover:bg-amber-400 transition text-sm"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* CONTENT */}
      <div className="max-w-5xl mx-auto px-6 py-8">

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-6 text-sm">
            {error}
          </div>
        )}

        {/* Stats Row */}
        {!loading && (
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-white rounded-xl p-4 border border-gray-100 text-center shadow-sm">
              <p className="text-2xl font-bold text-gray-800">{submissions.length}</p>
              <p className="text-sm text-gray-500">Total</p>
            </div>
            <div className="bg-white rounded-xl p-4 border border-gray-100 text-center shadow-sm">
              <p className="text-2xl font-bold text-yellow-600">{submissions.filter(s => s.status === 'pending').length}</p>
              <p className="text-sm text-gray-500">Pending</p>
            </div>
            <div className="bg-white rounded-xl p-4 border border-gray-100 text-center shadow-sm">
              <p className="text-2xl font-bold text-green-600">{submissions.filter(s => s.status === 'graded').length}</p>
              <p className="text-sm text-gray-500">Graded</p>
            </div>
          </div>
        )}

        {/* Filter Buttons */}
        <div className="flex gap-4 mb-6">
          {['all', 'assignment', 'quiz'].map(type => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-4 py-2 rounded-lg transition capitalize ${filterType === type
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-800 hover:bg-gray-100 border border-gray-200 shadow-sm'
                }`}
            >
              {type === 'all' ? 'All' : type === 'assignment' ? 'Assignments' : 'Quizzes'}
            </button>
          ))}
        </div>

        {/* Submissions List */}
        <div className="grid grid-cols-1 gap-4">
          {loading && initialLoad ? (
            <p className="text-gray-500 text-center py-8">Loading submissions...</p>
          ) : filteredSubmissions.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No submissions found</p>
          ) : (
            filteredSubmissions.map((submission) => (
              <div
                key={submission._id}
                className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 border-l-4 border-l-blue-600"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-grow">
                    <div className="flex items-center gap-2 mb-1">
                      {submission.type === 'assignment'
                        ? <FileText className="w-4 h-4 text-blue-500 flex-shrink-0" />
                        : <BarChart2 className="w-4 h-4 text-purple-500 flex-shrink-0" />}
                      <span className="text-xs uppercase tracking-wide font-bold text-gray-400">
                        {submission.type}
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-800">{submission.studentName}</h3>
                    <p className="text-gray-600 text-sm">{submission.title}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      Submitted: {new Date(submission.submittedAt).toLocaleDateString('en-US', {
                        year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                      })}
                    </p>

                    {/* Submission content preview */}
                    {submission.content && (
                      <p className="text-sm text-gray-600 mt-2 bg-gray-50 p-2 rounded-lg line-clamp-2">
                        {submission.content}
                      </p>
                    )}
                    {/* Student's submitted file */}
                    {submission.fileName && (
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <span className="text-xs text-blue-600">📎 {submission.fileName}</span>
                        {submission.fileData && (
                          <>
                            <button
                              onClick={() => openBase64InNewTab(submission.fileData)}
                              className="flex items-center gap-1 text-xs px-2 py-1 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition"
                            >
                              <Eye size={12} /> View
                            </button>
                            <button
                              onClick={() => downloadBase64File(submission.fileData, submission.fileName)}
                              className="flex items-center gap-1 text-xs px-2 py-1 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition"
                            >
                              <Download size={12} /> Download
                            </button>
                          </>
                        )}
                      </div>
                    )}
                    {submission.type === 'quiz' && submission.score !== null && (
                      <p className="text-sm text-purple-600 mt-1 font-medium">
                        Self-scored: {submission.score}/{submission.totalQuestions} ({submission.percentage}%)
                      </p>
                    )}

                    {/* Grade Badge */}
                    <div className="mt-3">
                      {submission.status === 'graded' ? (
                        <div>
                          <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-1 w-fit">
                            <CheckCircle className="w-3.5 h-3.5" />
                            Graded: {submission.marks}/100
                          </span>
                          {submission.feedback && (
                            <div className="mt-2 flex items-start gap-1 text-sm text-gray-600">
                              <MessageSquare size={14} className="text-gray-400 mt-0.5 flex-shrink-0" />
                              <span className="italic">"{submission.feedback}"</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-1 w-fit">
                          <Clock className="w-3.5 h-3.5" /> Pending Review
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Grade Button */}
                  <div className="flex gap-2 flex-shrink-0 ml-4">
                    {submission.status === 'pending' && (
                      <button
                        onClick={() => openForGrading(submission, false)}
                        className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition flex items-center gap-2 text-sm"
                      >
                        <Star size={16} />
                        Grade
                      </button>
                    )}
                    {submission.status === 'graded' && (
                      <button
                        onClick={() => openForGrading(submission, true)}
                        className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition text-sm"
                      >
                        Edit Grade
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Grading Modal */}
      {selectedSubmission && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-8 max-w-lg w-full shadow-2xl">
            <h2 className="text-2xl font-bold mb-2 text-gray-800">Grade Submission</h2>
            <p className="text-sm text-gray-500 mb-6">
              {selectedSubmission.type === 'assignment' ? '📄 Assignment' : '📊 Quiz'}
            </p>

            <div className="bg-gray-50 p-4 rounded-xl mb-6 border border-gray-100">
              <p className="text-gray-800 font-semibold">{selectedSubmission.studentName}</p>
              <p className="text-gray-600 text-sm mt-1">{selectedSubmission.title}</p>
              {selectedSubmission.content && (
                <p className="text-gray-500 text-xs mt-2 line-clamp-3">{selectedSubmission.content}</p>
              )}
            </div>

            {/* Grade Input */}
            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                <Star size={16} className="text-yellow-500" /> Marks (0–100)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                placeholder="Enter grade (0-100)"
                value={gradeInput}
                onChange={(e) => setGradeInput(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg font-semibold"
              />
            </div>

            {/* Comment Input */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                <MessageSquare size={16} className="text-blue-500" /> Comments / Feedback
              </label>
              <textarea
                rows={4}
                placeholder="Add feedback or comments for the student..."
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleGradeSubmit}
                disabled={grading}
                className="flex-1 bg-green-600 text-white px-4 py-3 rounded-xl hover:bg-green-700 transition font-semibold disabled:opacity-50"
              >
                {grading ? 'Submitting...' : 'Submit Grade & Feedback'}
              </button>
              <button
                onClick={() => {
                  setSelectedSubmission(null)
                  setGradeInput('')
                  setCommentInput('')
                }}
                className="flex-1 bg-gray-100 text-gray-700 px-4 py-3 rounded-xl hover:bg-gray-200 transition font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default TeacherCheckSubmissionsPage