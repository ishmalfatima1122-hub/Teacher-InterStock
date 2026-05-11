import { useState, useEffect } from 'react'
import { RefreshCw, TrendingUp, TrendingDown, Users, DollarSign, Activity, Star } from 'lucide-react'
import BackButton from '../components/BackButton'

const STUDENT_BACKEND = import.meta.env.VITE_STUDENT_BACKEND_URL || 'http://localhost:5001'
const TEACHER_SECRET = import.meta.env.VITE_JWT_SECRET || 'Jawad_InterStock_FYP@2024#xK9mP2qL7nR5!zW3'

const TeacherReviewPerformancePage = () => {
  const [students, setStudents] = useState([])
  const [sortBy, setSortBy] = useState('profitLoss')
  const [selectedStudent, setSelectedStudent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchPerformance = async () => {
    try {
      setLoading(true)
      const res = await fetch(`${STUDENT_BACKEND}/api/submissions/performance`, {
        headers: { 'x-teacher-secret': TEACHER_SECRET },
      })
      const data = await res.json()
      if (data.success) {
        setStudents(data.students)
        setError('')
      } else {
        setError('Failed to load performance data')
      }
    } catch {
      setError('Could not connect to student backend. Make sure both servers are running.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPerformance()
    const interval = setInterval(fetchPerformance, 30000)
    return () => clearInterval(interval)
  }, [])

  const sortedStudents = [...students].sort((a, b) => {
    if (sortBy === 'profitLoss') return b.profitLoss - a.profitLoss
    if (sortBy === 'balance') return b.tradingBalance - a.tradingBalance
    if (sortBy === 'percentage') return b.tradingPercentage - a.tradingPercentage
    return 0
  })

  const stats = students.length > 0 ? {
    totalStudents: students.length,
    activeStudents: students.filter(s => s.tradingBalance > 0).length,
    avgBalance: Math.round(students.reduce((sum, s) => sum + s.tradingBalance, 0) / students.length),
    topPerformer: students.reduce((max, s) => s.tradingPercentage > max.tradingPercentage ? s : max, students[0]),
  } : null

  return (
    <div className="min-h-screen bg-background-light pb-24">
      {/* Header */}
      <div className="bg-gradient-to-r from-teal-600 to-teal-700 text-white px-6 py-8">
        <div className="max-w-6xl mx-auto">
          <BackButton to="/teacher-dashboard" />
          <div className="flex items-center justify-between mt-6">
            <div>
              <h1 className="text-3xl font-bold">Student Trading Performance</h1>
              <p className="text-teal-100">Real-time P/L data from the student platform</p>
            </div>
            <button
              onClick={fetchPerformance}
              className="flex items-center gap-2 bg-teal-500 text-white px-4 py-2 rounded-lg hover:bg-teal-400 transition text-sm"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-6 text-sm">
            {error}
          </div>
        )}

        {loading && students.length === 0 ? (
          <div className="text-center py-12 text-text-secondary-light">Loading performance data...</div>
        ) : (
          <>
            {/* Quick Stats */}
            {stats && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                <div className="card p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <Users size={18} className="text-teal-600" />
                    <div className="text-2xl font-bold text-teal-600">{stats.totalStudents}</div>
                  </div>
                  <p className="text-sm text-text-secondary-light">Total Students</p>
                </div>
                <div className="card p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <Activity size={18} className="text-green-600" />
                    <div className="text-2xl font-bold text-green-600">{stats.activeStudents}</div>
                  </div>
                  <p className="text-sm text-text-secondary-light">Active Traders</p>
                </div>
                <div className="card p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <DollarSign size={18} className="text-blue-600" />
                    <div className="text-2xl font-bold text-blue-600">${stats.avgBalance.toLocaleString()}</div>
                  </div>
                  <p className="text-sm text-text-secondary-light">Avg Balance</p>
                </div>
                <div className="card p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <Star size={18} className="text-yellow-600" />
                    <div className="text-lg font-bold text-yellow-600 truncate">{stats.topPerformer?.name}</div>
                  </div>
                  <p className="text-sm text-text-secondary-light">Top Performer</p>
                </div>
              </div>
            )}

            {/* Sort Options */}
            <div className="mb-6 flex gap-3">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="profitLoss">Sort by Profit/Loss</option>
                <option value="balance">Sort by Balance</option>
                <option value="percentage">Sort by % Return</option>
              </select>
            </div>

            {students.length === 0 ? (
              <div className="card p-12 text-center text-text-secondary-light">
                <TrendingUp size={48} className="mx-auto mb-4 text-gray-300" />
                <p>No student portfolio data yet.</p>
                <p className="text-sm mt-2">Students need to log in and start trading on the student platform.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Students Table */}
                <div className="lg:col-span-2">
                  <div className="card overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="bg-teal-50 border-b">
                            <th className="px-6 py-3 text-left text-sm font-bold">#</th>
                            <th className="px-6 py-3 text-left text-sm font-bold">Student</th>
                            <th className="px-6 py-3 text-right text-sm font-bold">Balance</th>
                            <th className="px-6 py-3 text-right text-sm font-bold">P/L</th>
                            <th className="px-6 py-3 text-right text-sm font-bold">Return %</th>
                          </tr>
                        </thead>
                        <tbody>
                          {sortedStudents.map((student, idx) => (
                            <tr
                              key={student.studentId}
                              className={`border-b hover:bg-gray-50 cursor-pointer transition ${selectedStudent?.studentId === student.studentId ? 'bg-teal-50' : ''}`}
                              onClick={() => setSelectedStudent(student)}
                            >
                              <td className="px-6 py-4 text-sm font-bold text-text-secondary-light">{idx + 1}</td>
                              <td className="px-6 py-4">
                                <p className="font-bold">{student.name}</p>
                                <p className="text-xs text-text-secondary-light">{student.email}</p>
                              </td>
                              <td className="px-6 py-4 text-right font-bold">${student.tradingBalance.toLocaleString()}</td>
                              <td className={`px-6 py-4 text-right font-bold ${student.profitLoss >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {student.profitLoss >= 0 ? '+' : ''}${student.profitLoss.toLocaleString()}
                              </td>
                              <td className={`px-6 py-4 text-right font-bold ${student.tradingPercentage >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {student.tradingPercentage >= 0 ? '+' : ''}{student.tradingPercentage.toFixed(1)}%
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Detail Pane */}
                <div className="lg:col-span-1">
                  {selectedStudent ? (
                    <StudentDetail student={selectedStudent} />
                  ) : (
                    <div className="card p-8 text-center">
                      <p className="text-text-secondary-light">Click a student to view detailed performance</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Top & Needs-Help panels */}
            {students.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
                <div className="card p-6">
                  <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                    <TrendingUp size={20} className="text-green-600" /> Top Performers
                  </h3>
                  <div className="space-y-3">
                    {sortedStudents.slice(0, 3).map((s, idx) => (
                      <div key={s.studentId} className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                        <div>
                          <p className="font-bold text-sm">{idx + 1}. {s.name}</p>
                          <p className="text-xs text-text-secondary-light">${s.tradingBalance.toLocaleString()}</p>
                        </div>
                        <span className="text-green-600 font-bold">
                          {s.tradingPercentage >= 0 ? '+' : ''}{s.tradingPercentage.toFixed(1)}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="card p-6">
                  <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                    <TrendingDown size={20} className="text-red-600" /> Needs Support ⚠️
                  </h3>
                  <div className="space-y-3">
                    {students.filter(s => s.tradingPercentage < 0).slice(0, 3).map((s) => (
                      <div key={s.studentId} className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                        <div>
                          <p className="font-bold text-sm">{s.name}</p>
                          <p className="text-xs text-text-secondary-light">${s.tradingBalance.toLocaleString()}</p>
                        </div>
                        <span className="text-red-600 font-bold">{s.tradingPercentage.toFixed(1)}%</span>
                      </div>
                    ))}
                    {students.filter(s => s.tradingPercentage < 0).length === 0 && (
                      <p className="text-sm text-text-secondary-light">All students are in profit! 🎉</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

const StudentDetail = ({ student }) => {
  return (
    <div className="card p-6">
      <div className="mb-6">
        <h3 className="text-xl font-bold mb-1">{student.name}</h3>
        <p className="text-sm text-text-secondary-light">{student.email}</p>
      </div>

      <div className="space-y-4 border-t pt-4">
        <div>
          <p className="text-xs text-text-secondary-light mb-1">Current Balance</p>
          <p className="text-2xl font-bold text-teal-600">${student.tradingBalance.toLocaleString()}</p>
        </div>
        <div>
          <p className="text-xs text-text-secondary-light mb-1">Initial Balance</p>
          <p className="text-lg font-bold text-gray-500">${student.initialBalance.toLocaleString()}</p>
        </div>
        <div>
          <p className="text-xs text-text-secondary-light mb-1">Total Invested</p>
          <p className="text-lg font-bold text-blue-600">${student.totalInvested.toLocaleString()}</p>
        </div>
        <div>
          <p className="text-xs text-text-secondary-light mb-1">Profit / Loss</p>
          <p className={`text-2xl font-bold ${student.profitLoss >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {student.profitLoss >= 0 ? '+' : ''}${student.profitLoss.toLocaleString()}
          </p>
        </div>
        <div>
          <p className="text-xs text-text-secondary-light mb-1">Return %</p>
          <div className={`text-2xl font-bold ${student.tradingPercentage >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {student.tradingPercentage >= 0 ? '+' : ''}{student.tradingPercentage.toFixed(2)}%
          </div>
          <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
            <div
              className={`h-2 rounded-full ${student.tradingPercentage >= 0 ? 'bg-green-600' : 'bg-red-600'}`}
              style={{ width: `${Math.min(Math.abs(student.tradingPercentage) * 5, 100)}%` }}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 mt-2 text-sm text-center">
          <div className="bg-gray-50 rounded-lg p-2">
            <p className="font-bold text-gray-800">{student.holdingsCount}</p>
            <p className="text-xs text-text-secondary-light">Holdings</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-2">
            <p className="font-bold text-gray-800">{student.futuresCount}</p>
            <p className="text-xs text-text-secondary-light">Futures</p>
          </div>
        </div>
      </div>

      <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <p className="text-sm font-bold text-blue-700 mb-2">Analysis</p>
        <p className="text-xs text-blue-600">
          {student.tradingPercentage >= 10 && 'Outstanding performance! Keep up the excellent trading strategy.'}
          {student.tradingPercentage >= 0 && student.tradingPercentage < 10 && 'Good progress! Consider diversifying the portfolio.'}
          {student.tradingPercentage < 0 && student.tradingPercentage >= -5 && 'Slight loss. Review recent trades and adjust strategy.'}
          {student.tradingPercentage < -5 && 'Significant loss. Schedule a review session to discuss strategy.'}
        </p>
      </div>
    </div>
  )
}

export default TeacherReviewPerformancePage
