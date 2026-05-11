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
import { Upload, Eye, Download, Trash2, BookOpen, AlertCircle, Sparkles, Shuffle, Save, RotateCcw, CheckCircle2, BadgeInfo } from 'lucide-react'

const API_BASE = 'http://localhost:5000/api'

const TeacherUploadQuizzesPage = () => {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [quizzes, setQuizzes] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({ title: '', description: '' })
  const [file, setFile] = useState(null)
  const [fileError, setFileError] = useState('')
  const [uploadProgress, setUploadProgress] = useState(0)
  const [generatedQuiz, setGeneratedQuiz] = useState({ title: '', description: '', count: 10 })
  const [generatedQuestions, setGeneratedQuestions] = useState([])
  const [generatedLoading, setGeneratedLoading] = useState(false)
  const [generatedError, setGeneratedError] = useState('')
  const [savingGenerated, setSavingGenerated] = useState(false)
  const [swapState, setSwapState] = useState({ open: false, index: null })
  const [swapCandidates, setSwapCandidates] = useState([])
  const [swapLoading, setSwapLoading] = useState(false)
  const [swapError, setSwapError] = useState('')

  const optionLetters = ['A', 'B', 'C', 'D']

  useEffect(() => {
    if (!user?.id) return
    fetchQuizzes()
  }, [user])

  const fetchQuizzes = async () => {
    try {
      setLoading(true)
      const res = await fetch(`${API_BASE}/quizzes?teacher=${user.id}`)
      if (!res.ok) throw new Error()
      setQuizzes(await res.json())
    } catch {
      setError('Failed to load quizzes. Is the server running?')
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
    if (!formData.title || !formData.description) {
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
      const base64Data = await fileToBase64(file)
      setUploadProgress(60)

      const res = await authFetch(`${API_BASE}/quizzes`, {
        method: 'POST',
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
          teacher: user.id,
          fileName: file.name,
          fileType: file.type,

          content: base64Data,
          questions: [],
        }),
      })

      setUploadProgress(90)
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Failed to create quiz')
      }

      const data = await res.json()
      setQuizzes((prev) => [data.quiz, ...prev])
      setFormData({ title: '', description: '' })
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
    if (!window.confirm('Delete this quiz?')) return
    try {
      await authFetch(`${API_BASE}/quizzes/${id}`, { method: 'DELETE' })
      setQuizzes((prev) => prev.filter((q) => q._id !== id))
    } catch {
      alert('Failed to delete quiz.')
    }
  }

  const normalizeQuestion = (question, fallbackIndex = 0) => {
    if (!question?.question || !question?.options) return null
    const options = optionLetters.map((letter) => question.options?.[letter] || '')
    if (options.some((option) => !option)) return null

    const answerIndex = optionLetters.indexOf(question.answer)
    return {
      id: question._id || `${question.sourceDataset || 'bank'}-${question.sourceSplit || 'train'}-${question.sourceIndex ?? fallbackIndex}`,
      questionText: question.question,
      options,
      correctAnswer: answerIndex >= 0 ? answerIndex : 0,
      explanation: question.explanation || '',
      difficulty: question.difficulty || 'medium',
      sourceDataset: question.sourceDataset || '',
    }
  }

  const dedupeQuestions = (items) => {
    const seen = new Set()
    return items.filter((item) => {
      const key = item.questionText.trim().toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
  }

  const loadGeneratedQuestions = async () => {
    if (!generatedQuiz.title || !generatedQuiz.description) {
      setGeneratedError('Please enter a title and description for the quiz draft first.')
      return
    }

    setGeneratedLoading(true)
    setGeneratedError('')
    try {
      const requestedCount = Number.parseInt(generatedQuiz.count, 10) || 10
      const res = await authFetch(`${API_BASE}/quizzes/generate?count=${requestedCount}`)
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Failed to generate quiz questions')
      }

      const data = await res.json()
      const mapped = dedupeQuestions(
        (data.questions || [])
          .map((question, index) => normalizeQuestion(question, index))
          .filter(Boolean)
      )

      if (!mapped.length) {
        throw new Error('No valid questions were returned from the question bank.')
      }

      setGeneratedQuestions(mapped)
    } catch (err) {
      setGeneratedError(err.message)
    } finally {
      setGeneratedLoading(false)
    }
  }

  const openSwapDialog = async (index) => {
    setSwapState({ open: true, index })
    setSwapLoading(true)
    setSwapError('')
    setSwapCandidates([])

    try {
      const res = await authFetch(`${API_BASE}/quizzes/generate?count=8`)
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Failed to load replacement questions')
      }

      const data = await res.json()
      const currentQuestionKeys = new Set(
        generatedQuestions
          .filter((_, currentIndex) => currentIndex !== index)
          .map((question) => question.questionText.trim().toLowerCase())
      )

      const replacements = dedupeQuestions(
        (data.questions || [])
          .map((question, questionIndex) => normalizeQuestion(question, questionIndex))
          .filter(Boolean)
          .filter((question) => !currentQuestionKeys.has(question.questionText.trim().toLowerCase()))
      )

      setSwapCandidates(replacements)
      if (!replacements.length) {
        setSwapError('No alternate question was available. Try generating again.')
      }
    } catch (err) {
      setSwapError(err.message)
    } finally {
      setSwapLoading(false)
    }
  }

  const applySwap = (replacement) => {
    setGeneratedQuestions((prev) => prev.map((question, index) => (index === swapState.index ? replacement : question)))
    setSwapState({ open: false, index: null })
    setSwapCandidates([])
    setSwapError('')
  }

  const saveGeneratedQuiz = async () => {
    if (!generatedQuiz.title || !generatedQuiz.description) {
      setGeneratedError('Title and description are required before saving.')
      return
    }
    if (!generatedQuestions.length) {
      setGeneratedError('Generate questions first before saving the quiz.')
      return
    }

    setSavingGenerated(true)
    setGeneratedError('')

    try {
      const payload = {
        title: generatedQuiz.title,
        description: generatedQuiz.description,
        teacher: user.id,
        fileName: '',
        fileType: '',
        content: '',
        questions: generatedQuestions.map((question) => ({
          questionText: question.questionText,
          options: question.options,
          correctAnswer: question.correctAnswer,
        })),
      }

      const res = await authFetch(`${API_BASE}/quizzes`, {
        method: 'POST',
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Failed to save the quiz')
      }

      const data = await res.json()
      setQuizzes((prev) => [data.quiz, ...prev])
      setGeneratedQuiz({ title: '', description: '', count: 10 })
      setGeneratedQuestions([])
    } catch (err) {
      setGeneratedError(err.message)
    } finally {
      setSavingGenerated(false)
    }
  }

  const formatDate = (d) => d ? new Date(d).toISOString().split('T')[0] : ''

  return (
    <div className="min-h-screen bg-background-light pb-24">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-purple-700 text-white px-6 py-8">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div>
            <BackButton to="/teacher-dashboard" />
            <h1 className="text-3xl font-bold mt-2">Quiz Builder</h1>
            <p className="text-purple-100 text-sm">Generate MCQ drafts from the finance question bank or still upload a file quiz if needed</p>
          </div>
          <Button onClick={() => { setShowForm(!showForm); setError(''); setFileError('') }} className="text-purple-600">
            {showForm ? 'Cancel' : '+ New Quiz'}
          </Button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg mb-6 flex items-center gap-2">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        <div className="bg-white border border-purple-200 p-6 rounded-2xl shadow-sm mb-8">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Sparkles size={18} className="text-purple-600" />
                <h2 className="text-xl font-bold text-gray-800">Generate MCQ Quiz Draft</h2>
              </div>
              <p className="text-sm text-gray-500">Pull random finance questions, review them one by one, swap any weak pick, then save the final quiz.</p>
            </div>
            <div className="text-xs text-gray-500 bg-purple-50 border border-purple-100 px-3 py-2 rounded-lg flex items-center gap-2">
              <BadgeInfo size={14} className="text-purple-600" /> Works like the student dummy quiz flow, but teacher-controlled.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
            <TextField
              label="Quiz Title"
              name="generatedTitle"
              placeholder="e.g., Futures and Options Basics"
              value={generatedQuiz.title}
              onChange={(e) => setGeneratedQuiz((prev) => ({ ...prev, title: e.target.value }))}
              required
            />
            <TextField
              label="Questions"
              name="questionCount"
              type="number"
              min="1"
              max="50"
              value={generatedQuiz.count}
              onChange={(e) => setGeneratedQuiz((prev) => ({ ...prev, count: e.target.value }))}
              required
            />
            <div className="md:col-span-3">
              <label className="block text-sm font-medium mb-2">Description</label>
              <textarea
                value={generatedQuiz.description}
                onChange={(e) => setGeneratedQuiz((prev) => ({ ...prev, description: e.target.value }))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                rows={3}
                placeholder="Describe the quiz..."
              />
            </div>
          </div>

          {generatedError && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg mb-4 flex items-center gap-2">
              <AlertCircle size={16} /> {generatedError}
            </div>
          )}

          <div className="flex flex-wrap gap-3 mb-6">
            <button
              type="button"
              onClick={loadGeneratedQuestions}
              disabled={generatedLoading}
              className="bg-purple-600 text-white px-6 py-2.5 rounded-xl hover:bg-purple-700 transition disabled:opacity-50 flex items-center gap-2"
            >
              <Sparkles size={16} /> {generatedLoading ? 'Generating...' : 'Generate Draft'}
            </button>
            <button
              type="button"
              onClick={() => {
                setGeneratedQuestions([])
                setGeneratedError('')
                setSwapError('')
              }}
              className="bg-gray-200 text-gray-700 px-6 py-2.5 rounded-xl hover:bg-gray-300 transition flex items-center gap-2"
            >
              <RotateCcw size={16} /> Clear Draft
            </button>
          </div>

          {generatedQuestions.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <CheckCircle2 size={16} className="text-green-600" />
                  {generatedQuestions.length} questions ready for review.
                </div>
                <button
                  type="button"
                  onClick={saveGeneratedQuiz}
                  disabled={savingGenerated}
                  className="bg-green-600 text-white px-6 py-2.5 rounded-xl hover:bg-green-700 transition disabled:opacity-50 flex items-center gap-2"
                >
                  <Save size={16} /> {savingGenerated ? 'Saving...' : 'Save Final Quiz'}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {generatedQuestions.map((question, index) => (
                  <div key={question.id} className="border border-gray-200 rounded-2xl p-5 bg-gray-50">
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-semibold uppercase tracking-wide text-purple-700 bg-purple-100 px-2 py-1 rounded-full">Question {index + 1}</span>
                          <span className="text-xs font-semibold uppercase tracking-wide text-gray-600 bg-white px-2 py-1 rounded-full border border-gray-200">{question.difficulty}</span>
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900">{question.questionText}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => openSwapDialog(index)}
                        className="px-4 py-2 bg-white text-purple-600 rounded-xl border border-purple-200 hover:bg-purple-50 transition flex items-center gap-2"
                      >
                        <Shuffle size={15} /> Swap
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {question.options.map((option, optionIndex) => {
                        const isCorrect = optionIndex === question.correctAnswer
                        return (
                          <div
                            key={`${question.id}-${optionIndex}`}
                            className={`rounded-xl border px-4 py-3 text-sm ${isCorrect ? 'border-green-300 bg-green-50 text-green-800' : 'border-gray-200 bg-white text-gray-700'}`}
                          >
                            <span className="font-semibold mr-2">{optionLetters[optionIndex]}.</span>
                            {option}
                            {isCorrect && <span className="ml-2 text-green-700 font-semibold">Correct</span>}
                          </div>
                        )
                      })}
                    </div>

                    {question.explanation && (
                      <p className="mt-4 text-sm text-gray-500"><strong>Explanation:</strong> {question.explanation}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Create Form ── */}
        {showForm && (
          <div className="bg-purple-50 border border-purple-200 p-6 rounded-2xl shadow-sm mb-8">
            <h2 className="text-xl font-bold text-gray-800 mb-5">New Quiz</h2>
            <form onSubmit={handleSubmit} className="space-y-5">
              <TextField
                label="Quiz Title"
                name="title"
                placeholder="e.g., Basics of Stock Trading"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
              />
              <div>
                <label className="block text-sm font-medium mb-2">Description</label>
                <textarea
                  name="description"
                  placeholder="Describe the quiz..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                  rows={3}
                  required
                />
              </div>

              {/* File Upload Zone */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Attach Quiz PDF or Image <span className="text-gray-400 font-normal">(max {MAX_FILE_SIZE_LABEL})</span>
                </label>
                <label className="cursor-pointer block">
                  <div className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${fileError ? 'border-red-400 bg-red-50' : file ? 'border-purple-400 bg-purple-50' : 'border-gray-300 hover:border-purple-400 bg-gray-50'}`}>
                    <Upload className={`mx-auto mb-2 ${file ? 'text-purple-500' : 'text-gray-400'}`} size={32} />
                    {file ? (
                      <div>
                        <p className="font-semibold text-purple-700">{file.name}</p>
                        <p className="text-sm text-purple-600">{formatFileSize(file.size)}</p>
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

              {uploadProgress > 0 && (
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-purple-500 h-2 rounded-full transition-all" style={{ width: `${uploadProgress}%` }} />
                </div>
              )}

              <div className="flex gap-3">
                <button type="submit" disabled={saving} className="bg-purple-600 text-white px-6 py-2.5 rounded-xl hover:bg-purple-700 transition disabled:opacity-50 flex items-center gap-2">
                  <Upload size={16} /> {saving ? 'Uploading...' : 'Create Quiz'}
                </button>
                <button type="button" onClick={() => { setShowForm(false); setFile(null); setFileError('') }} className="bg-gray-200 text-gray-700 px-6 py-2.5 rounded-xl hover:bg-gray-300 transition">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {swapState.open && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[85vh] overflow-y-auto">
              <div className="p-5 border-b border-gray-200 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Swap Question</h3>
                  <p className="text-sm text-gray-500">Pick a replacement question for slot {swapState.index !== null ? swapState.index + 1 : ''}.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSwapState({ open: false, index: null })
                    setSwapCandidates([])
                    setSwapError('')
                  }}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <Trash2 size={18} />
                </button>
              </div>

              <div className="p-5 space-y-4">
                {swapLoading && <div className="text-center text-gray-500 py-8">Loading replacement questions...</div>}
                {swapError && <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg">{swapError}</div>}

                {!swapLoading && swapCandidates.length > 0 && (
                  <div className="space-y-3">
                    {swapCandidates.map((candidate) => (
                      <button
                        type="button"
                        key={candidate.id}
                        onClick={() => applySwap(candidate)}
                        className="w-full text-left border border-gray-200 rounded-xl p-4 hover:border-purple-300 hover:bg-purple-50 transition"
                      >
                        <div className="flex items-center justify-between gap-3 mb-2">
                          <span className="text-xs font-semibold uppercase tracking-wide text-purple-700 bg-purple-100 px-2 py-1 rounded-full">{candidate.difficulty}</span>
                          <span className="text-xs text-gray-500">Select to replace</span>
                        </div>
                        <p className="font-medium text-gray-900 mb-2">{candidate.questionText}</p>
                        <p className="text-sm text-gray-500">{candidate.options.map((option, optionIndex) => `${optionLetters[optionIndex]}. ${option}`).join(' · ')}</p>
                      </button>
                    ))}
                  </div>
                )}

                {!swapLoading && !swapCandidates.length && !swapError && (
                  <div className="text-center text-gray-500 py-8">No replacement questions available.</div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── Quizzes List ── */}
        <h2 className="text-2xl font-bold mb-6">Your Quizzes</h2>
        {loading ? (
          <div className="card p-8 text-center text-text-secondary-light">Loading quizzes...</div>
        ) : quizzes.length === 0 ? (
          <div className="card p-8 text-center">
            <BookOpen size={40} className="mx-auto mb-3 text-gray-300" />
            <p className="text-text-secondary-light mb-4">No quizzes yet</p>
            <Button onClick={() => setShowForm(true)}>Create Your First Quiz</Button>
          </div>
        ) : (
          <div className="space-y-4">
            {quizzes.map((quiz) => (
              <div key={quiz._id} className="card p-6 border-l-4 border-l-purple-500">
                <div className="flex justify-between items-start gap-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold mb-1">{quiz.title}</h3>
                    <p className="text-text-secondary-light text-sm mb-2">{quiz.description}</p>
                    <div className="flex items-center gap-3 text-sm text-gray-500 flex-wrap">
                      <span>Created: {formatDate(quiz.createdAt)}</span>
                      {quiz.fileName && (
                        <span className="flex items-center gap-1">
                          <BookOpen size={14} className="text-purple-500" />
                          <strong>{quiz.fileName}</strong>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2 flex-shrink-0 flex-wrap justify-end">
                    {quiz.content && (
                      <>
                        <button
                          onClick={() => openBase64InNewTab(quiz.content)}
                          className="px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition text-sm flex items-center gap-1"
                        >
                          <Eye size={15} /> Preview
                        </button>
                        <button
                          onClick={() => downloadBase64File(quiz.content, quiz.fileName)}
                          className="px-3 py-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition text-sm flex items-center gap-1"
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
                      onClick={() => handleDelete(quiz._id)}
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

export default TeacherUploadQuizzesPage
