// Dummy student data for teachers
export const dummyStudents = [
  {
    id: '1',
    name: 'Jawad',
    email: 'jawad@gmail.com',
    status: 'active',
    tradingBalance: 50000,
    profitLoss: 2500,
    tradingPercentage: 5.2
  },
  {
    id: '2',
    name: 'Ishmal',
    email: 'ishmal@gmail.com',
    status: 'active',
    tradingBalance: 45000,
    profitLoss: -1200,
    tradingPercentage: -2.6
  },
  {
    id: '3',
    name: 'Ayesha',
    email: 'ayesha@gmail.com',
    status: 'active',
    tradingBalance: 55000,
    profitLoss: 4500,
    tradingPercentage: 8.9
  },
  {
    id: '4',
    name: 'Ali',
    email: 'ali@gmail.com',
    status: 'active',
    tradingBalance: 48000,
    profitLoss: 1800,
    tradingPercentage: 3.9
  },
  {
    id: '5',
    name: 'Moaeed',
    email: 'moaeed@gmail.com',
    status: 'inactive',
    tradingBalance: 40000,
    profitLoss: -500,
    tradingPercentage: -1.2
  },
  {
    id: '6',
    name: 'Faisal',
    email: 'faisal@gmail.com',
    status: 'active',
    tradingBalance: 52000,
    profitLoss: 3200,
    tradingPercentage: 6.5
  },
  {
    id: '7',
    name: 'Laiba',
    email: 'laiba@gmail.com',
    status: 'active',
    tradingBalance: 58000,
    profitLoss: 5800,
    tradingPercentage: 11.1
  }
]

// Dummy assignments (unchanged)
export const dummyAssignments = [
  {
    id: 'assign-1',
    title: 'Stock Market Analysis Report',
    description: 'Analyze a stock of your choice and prepare a detailed report',
    dueDate: '2025-12-15',
    status: 'active',
    totalSubmissions: 7,
    pendingReview: 3,
    createdAt: '2025-12-01'
  },
  {
    id: 'assign-2',
    title: 'Portfolio Management Strategy',
    description: 'Create a balanced portfolio strategy with reasoning',
    dueDate: '2025-12-20',
    status: 'active',
    totalSubmissions: 5,
    pendingReview: 5,
    createdAt: '2025-12-02'
  },
  {
    id: 'assign-3',
    title: 'Risk Assessment Exercise',
    description: 'Assess the risk factors in trading',
    dueDate: '2025-12-10',
    status: 'submitted',
    totalSubmissions: 7,
    pendingReview: 0,
    createdAt: '2025-11-25'
  }
]

// Dummy quizzes (unchanged)
export const dummyQuizzes = [
  {
    id: 'quiz-1',
    title: 'Basics of Stock Trading',
    description: 'Test your knowledge on stock trading fundamentals',
    totalQuestions: 20,
    passingScore: 70,
    createdAt: '2025-12-01',
    status: 'active',
    totalAttempts: 45,
    averageScore: 76,
    questions: [
      { qno: 1, question: 'What is a stock?', options: ['A share in a company', 'A bond', 'A commodity', 'Currency'], correct: 0 },
      { qno: 2, question: 'What is a dividend?', options: ['Loss of investment', 'Share of company profits', 'Interest rate', 'Trading fee'], correct: 1 },
      { qno: 3, question: 'What is the stock market?', options: ['Place to buy groceries', 'Platform for trading securities', 'Bank', 'Insurance company'], correct: 1 },
      { qno: 4, question: 'What does IPO mean?', options: ['Initial Public Offering', 'International Price Organization', 'Initial Product Offering', 'Investment Priority Order'], correct: 0 },
      { qno: 5, question: 'What is market capitalization?', options: ['Total company worth', 'Trading volume', 'Stock price only', 'Dividend amount'], correct: 0 },
    ]
  },
  {
    id: 'quiz-2',
    title: 'Technical Analysis',
    description: 'Learn about technical analysis in trading',
    totalQuestions: 15,
    passingScore: 75,
    createdAt: '2025-12-03',
    status: 'active',
    totalAttempts: 32,
    averageScore: 72,
    questions: [
      { qno: 1, question: 'What is a candlestick chart?', options: ['Price chart type', 'Volume indicator', 'Trend line', 'Moving average'], correct: 0 },
      { qno: 2, question: 'What does RSI mean?', options: ['Relative Strength Index', 'Risk Security Index', 'Return Stock Index', 'Rate Stock Index'], correct: 0 },
      { qno: 3, question: 'What is support level?', options: ['Price floor', 'Technical analysis', 'Trading volume', 'Market cap'], correct: 0 },
    ]
  },
  {
    id: 'quiz-3',
    title: 'Risk Management',
    description: 'Understand risk management strategies',
    totalQuestions: 18,
    passingScore: 70,
    createdAt: '2025-12-05',
    status: 'active',
    totalAttempts: 28,
    averageScore: 78,
    questions: [
      { qno: 1, question: 'What is stop loss?', options: ['Automatic sell order', 'Trading tool', 'Risk limit', 'All of above'], correct: 3 },
      { qno: 2, question: 'What is portfolio diversification?', options: ['Buying one stock', 'Spreading investments', 'High risk strategy', 'Day trading'], correct: 1 },
    ]
  }
]

// Dummy study materials (unchanged)
export const dummyMaterials = [
  {
    id: 'mat-1',
    title: 'Introduction to Stock Market',
    type: 'pdf',
    uploadedAt: '2025-12-01',
    downloads: 45,
    fileSize: '2.4 MB'
  },
  {
    id: 'mat-2',
    title: 'Trading Strategies 101',
    type: 'pdf',
    uploadedAt: '2025-12-03',
    downloads: 38,
    fileSize: '3.1 MB'
  },
  {
    id: 'mat-3',
    title: 'Market Analysis Guide',
    type: 'pdf',
    uploadedAt: '2025-12-05',
    downloads: 52,
    fileSize: '4.2 MB'
  },
  {
    id: 'mat-4',
    title: 'Portfolio Management',
    type: 'pdf',
    uploadedAt: '2025-12-07',
    downloads: 31,
    fileSize: '2.8 MB'
  }
]

// Dummy chatrooms with student names from submissions
export const dummyChatrooms = [
  {
    id: 'chat-1',
    name: 'Stock Trading Strategies',
    description: 'Share and discuss stock trading tips and strategies',
    members: 6,
    messagesCount: 89,
    lastActivity: '2 hours ago',
    createdAt: '2025-11-25',
    studentNames: ['Jawad', 'Ayesha', 'Faisal', 'Ali', 'Ishmal', 'Laiba']
  },
  {
    id: 'chat-2',
    name: 'Forex & Commodities',
    description: 'Discuss forex trading and commodity investments',
    members: 5,
    messagesCount: 67,
    lastActivity: '1 hour ago',
    createdAt: '2025-12-02',
    studentNames: ['Jawad', 'Ayesha', 'Faisal', 'Ali', 'Laiba']
  },
  {
    id: 'chat-3',
    name: 'Market Trends & Analysis',
    description: 'Latest market news, trends and technical analysis',
    members: 7,
    messagesCount: 124,
    lastActivity: '5 mins ago',
    createdAt: '2025-11-20',
    studentNames: ['Jawad', 'Ishmal', 'Ayesha', 'Ali', 'Faisal', 'Laiba', 'Moaeed']
  },
  {
    id: 'chat-4',
    name: 'Risk Management & Hedging',
    description: 'Discuss risk management strategies and hedging techniques',
    members: 6,
    messagesCount: 45,
    lastActivity: '30 mins ago',
    createdAt: '2025-12-01',
    studentNames: ['Jawad', 'Ayesha', 'Faisal', 'Ali', 'Ishmal', 'Laiba']
  }
]

// Dummy submissions with type field
export const dummySubmissions = [
  {
    id: 'sub-1',
    type: 'assignment',
    assignmentId: 'assign-1',
    title: 'Stock Market Analysis Report',
    studentId: '1',
    studentName: 'Jawad',
    submittedDate: '2025-12-08',
    status: 'pending',
    grade: null,
    pdfUrl: '/sample-submission.pdf',
    feedback: null
  },
  {
    id: 'sub-2',
    type: 'assignment',
    assignmentId: 'assign-1',
    title: 'Stock Market Analysis Report',
    studentId: '3',
    studentName: 'Ayesha',
    submittedDate: '2025-12-09',
    status: 'pending',
    grade: null,
    pdfUrl: '/sample-submission.pdf',
    feedback: null
  },
  {
    id: 'sub-3',
    type: 'assignment',
    assignmentId: 'assign-1',
    title: 'Stock Market Analysis Report',
    studentId: '6',
    studentName: 'Faisal',
    submittedDate: '2025-12-07',
    status: 'graded',
    grade: 88,
    pdfUrl: '/sample-submission.pdf',
    feedback: 'Good analysis and well structured report'
  },
  {
    id: 'sub-4',
    type: 'assignment',
    assignmentId: 'assign-2',
    title: 'Portfolio Management Strategy',
    studentId: '2',
    studentName: 'Ishmal',
    submittedDate: '2025-12-12',
    status: 'pending',
    grade: null,
    pdfUrl: '/sample-submission.pdf',
    feedback: null
  },
  {
    id: 'sub-5',
    type: 'assignment',
    assignmentId: 'assign-2',
    title: 'Portfolio Management Strategy',
    studentId: '4',
    studentName: 'Ali',
    submittedDate: '2025-12-11',
    status: 'pending',
    grade: null,
    pdfUrl: '/sample-submission.pdf',
    feedback: null
  },
  {
    id: 'sub-6',
    type: 'quiz',
    quizId: 'quiz-1',
    title: 'Basics of Stock Trading',
    studentId: '1',
    studentName: 'Jawad',
    submittedDate: '2025-12-05',
    status: 'graded',
    grade: 90,
    pdfUrl: '/sample-submission.pdf',
    feedback: 'Excellent performance'
  },
  {
    id: 'sub-7',
    type: 'quiz',
    quizId: 'quiz-1',
    title: 'Basics of Stock Trading',
    studentId: '3',
    studentName: 'Ayesha',
    submittedDate: '2025-12-06',
    status: 'graded',
    grade: 80,
    pdfUrl: '/sample-submission.pdf',
    feedback: 'Good work, review question 3'
  },
  {
    id: 'sub-8',
    type: 'quiz',
    quizId: 'quiz-2',
    title: 'Technical Analysis',
    studentId: '7',
    studentName: 'Laiba',
    submittedDate: '2025-12-10',
    status: 'pending',
    grade: null,
    pdfUrl: '/sample-submission.pdf',
    feedback: null
  }
]

// Dummy announcements (unchanged)
export const dummyAnnouncements = [
  {
    id: 'ann-1',
    title: 'Quiz Reminder',
    message: 'Please complete the Technical Analysis quiz by next Friday',
    date: '2025-12-04',
    priority: 'high'
  },
  {
    id: 'ann-2',
    title: 'New Study Materials Available',
    message: 'Check out the new Market Analysis Guide in the study materials section',
    date: '2025-12-03',
    priority: 'medium'
  },
  {
    id: 'ann-3',
    title: 'Assignment Extension',
    message: 'The Stock Market Analysis Report deadline has been extended to Dec 15',
    date: '2025-12-02',
    priority: 'high'
  }
]

// Dummy chat messages (unchanged)
export const dummyChatMessages = {
  'chat-1': [
    { id: 'm1', studentName: 'Jawad', message: 'When is the next trading session?', timestamp: '10:30 AM' },
    { id: 'm2', studentName: 'Ayesha', message: 'Looking forward to it!', timestamp: '10:35 AM' },
    { id: 'm3', studentName: 'Ali', message: 'I have a question about portfolio balancing', timestamp: '10:40 AM' },
    { id: 'm4', studentName: 'Faisal', message: 'Check the announcements for updates', timestamp: '10:42 AM' }
  ],
  'chat-2': [
    { id: 'm1', studentName: 'Laiba', message: 'Using stop loss is really important', timestamp: '2:15 PM' },
    { id: 'm2', studentName: 'Jawad', message: 'Agreed, saved me from big losses', timestamp: '2:20 PM' },
    { id: 'm3', studentName: 'Ishmal', message: 'What percentage do you recommend?', timestamp: '2:25 PM' }
  ],
  'chat-3': [
    { id: 'm1', studentName: 'Ali', message: 'Can someone explain the report format?', timestamp: '1:10 PM' },
    { id: 'm2', studentName: 'Moaeed', message: 'I think it should include analysis sections', timestamp: '1:15 PM' },
    { id: 'm3', studentName: 'Ayesha', message: 'Yes, and make sure to cite your sources', timestamp: '1:20 PM' }
  ],
  'chat-4': [
    { id: 'm1', studentName: 'Faisal', message: 'Stock market down 2% today', timestamp: '11:00 AM' },
    { id: 'm2', studentName: 'Laiba', message: 'Good buying opportunity', timestamp: '11:05 AM' },
    { id: 'm3', studentName: 'Jawad', message: "Let's see how it closes", timestamp: '11:10 AM' }
  ]
}

// Dummy quiz submissions (unchanged)
export const dummyQuizSubmissions = [
  {
    id: 'qsub-1',
    quizId: 'quiz-1',
    quizTitle: 'Basics of Stock Trading',
    studentId: '1',
    studentName: 'Jawad',
    submittedAt: '2025-12-05',
    score: 18,
    totalQuestions: 20,
    percentage: 90,
    status: 'submitted',
    answers: [
      { qno: 1, answer: 'A', correct: true },
      { qno: 2, answer: 'B', correct: true },
      { qno: 3, answer: 'C', correct: true },
      { qno: 4, answer: 'D', correct: false }
    ]
  },
  {
    id: 'qsub-2',
    quizId: 'quiz-1',
    quizTitle: 'Basics of Stock Trading',
    studentId: '3',
    studentName: 'Ayesha',
    submittedAt: '2025-12-06',
    score: 16,
    totalQuestions: 20,
    percentage: 80,
    status: 'submitted',
    answers: [
      { qno: 1, answer: 'A', correct: true },
      { qno: 2, answer: 'B', correct: true },
      { qno: 3, answer: 'B', correct: false },
      { qno: 4, answer: 'D', correct: true }
    ]
  }
]


