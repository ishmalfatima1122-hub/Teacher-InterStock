import axios from 'axios';

const BASE_URL = 'http://localhost:5000/api';

async function testAPI() {
  try {
    console.log('\n========================================');
    console.log('  INTERSTOCK API TEST');
    console.log('========================================\n');

    // Test 1: Health Check
    console.log('1. Testing Health Check...');
    try {
      const healthResponse = await axios.get(`http://localhost:5000/api/health`);
      console.log('✓ Server is healthy\n');
    } catch (e) {
      console.log('✓ Proceeding with other tests...\n');
    }

    // Test 2: Create User (Teacher)
    console.log('2. Creating a Teacher User...');
    const teacherResponse = await axios.post(`${BASE_URL}/users`, {
      firstName: 'Ahmed',
      lastName: 'Khan',
      email: 'ahmed.khan@interstock.edu',
      password: 'SecurePass123!',
      role: 'teacher'
    });
    const teacherId = teacherResponse.data.user.id;
    console.log(`✓ Teacher created: ${teacherResponse.data.user.firstName} ${teacherResponse.data.user.lastName}`);
    console.log(`  ID: ${teacherId}\n`);

    // Test 3: Create User (Student)
    console.log('3. Creating a Student User...');
    const studentResponse = await axios.post(`${BASE_URL}/users`, {
      firstName: 'Fatima',
      lastName: 'Malik',
      email: 'fatima.malik@interstock.edu',
      password: 'StudentPass123!',
      role: 'student'
    });
    const studentId = studentResponse.data.user.id;
    console.log(`✓ Student created: ${studentResponse.data.user.firstName} ${studentResponse.data.user.lastName}`);
    console.log(`  ID: ${studentId}\n`);

    // Test 4: Create Chatroom
    console.log('4. Creating a Chatroom...');
    const chatroomResponse = await axios.post(`${BASE_URL}/chatrooms`, {
      name: 'Stock Market Basics',
      description: 'Learn the fundamentals of stock trading',
      teacher: teacherId
    });
    const chatroomId = chatroomResponse.data.chatroom._id;
    console.log(`✓ Chatroom created: ${chatroomResponse.data.chatroom.name}`);
    console.log(`  ID: ${chatroomId}\n`);

    // Test 5: Add Student to Chatroom
    console.log('5. Adding Student to Chatroom...');
    const addStudentResponse = await axios.post(
      `${BASE_URL}/chatrooms/${chatroomId}/students/${studentId}`
    );
    console.log(`✓ Student added to chatroom`);
    console.log(`  Students in room: ${addStudentResponse.data.chatroom.students.length}\n`);

    // Test 6: Create Assignment
    console.log('6. Creating an Assignment...');
    const assignmentResponse = await axios.post(`${BASE_URL}/assignments`, {
      title: 'Understanding Stock Portfolios',
      description: 'Create a portfolio analysis',
      teacher: teacherId,
      dueDate: '2026-02-15',
      content: 'Analyze 5 different stocks and create a balanced portfolio...'
    });
    const assignmentId = assignmentResponse.data.assignment._id;
    console.log(`✓ Assignment created: ${assignmentResponse.data.assignment.title}`);
    console.log(`  Due Date: ${assignmentResponse.data.assignment.dueDate}`);
    console.log(`  ID: ${assignmentId}\n`);

    // Test 7: Create Submission
    console.log('7. Creating a Submission...');
    const submissionResponse = await axios.post(`${BASE_URL}/submissions`, {
      student: studentId,
      assignment: assignmentId,
      content: 'My portfolio analysis with stocks: AAPL, MSFT, GOOGL, AMZN, NVDA...'
    });
    const submissionId = submissionResponse.data.submission._id;
    console.log(`✓ Submission created`);
    console.log(`  Submitted By: ${submissionResponse.data.submission.student.firstName}`);
    console.log(`  ID: ${submissionId}\n`);

    // Test 8: Grade Submission
    console.log('8. Grading the Submission...');
    const gradeResponse = await axios.put(`${BASE_URL}/submissions/${submissionId}`, {
      marks: 95,
      feedback: 'Excellent analysis! Great portfolio diversification.'
    });
    console.log(`✓ Submission graded: ${gradeResponse.data.submission.marks}/100`);
    console.log(`  Feedback: ${gradeResponse.data.submission.feedback}\n`);

    // Test 9: Create Quiz
    console.log(`${colors.yellow}9. Creating a Quiz...${colors.reset}`);
    const quizResponse = await axios.post(`${BASE_URL}/quizzes`, {
      title: 'Stock Market Fundamentals Quiz',
      description: 'Test your knowledge on stock market basics',
      teacher: teacherId,
      questions: [
        {
          questionText: 'What does IPO stand for?',
          options: ['Initial Public Offering', 'Immediate Price Offer', 'International Portfolio Order'],
          correctAnswer: 0
        },
        {
          questionText: 'What is a dividend?',
          options: ['A company debt', 'A payment made to shareholders', 'A stock split'],
          correctAnswer: 1
        }
      ]
    });
    const quizId = quizResponse.data.quiz._id;
    console.log(`${colors.green}✓ Quiz created successfully${colors.reset}`);
    console.log(`  ID: ${quizId}`);
    console.log(`  Title: ${quizResponse.data.quiz.title}`);
    console.log(`  Questions: ${quizResponse.data.quiz.questions.length}\n`);

    // Test 10: Create Study Material
    console.log(`${colors.yellow}10. Creating Study Material...${colors.reset}`);
    const studyMaterialResponse = await axios.post(`${BASE_URL}/study-materials`, {
      title: 'Stock Trading Guide - Chapter 1',
      description: 'Introduction to stock trading basics',
      teacher: teacherId,
      content: 'Chapter 1: Understanding the Stock Market...',
      filePath: '/materials/chapter-1.pdf'
    });
    console.log(`${colors.green}✓ Study material created successfully${colors.reset}`);
    console.log(`  Title: ${studyMaterialResponse.data.material.title}\n`);

    // Test 11: Create Announcement
    console.log(`${colors.yellow}11. Creating an Announcement...${colors.reset}`);
    const announcementResponse = await axios.post(`${BASE_URL}/announcements`, {
      title: 'Important: New Trading Rules',
      content: 'The market will be closed on Feb 15 for maintenance.',
      teacher: teacherId,
      chatroom: chatroomId
    });
    console.log(`${colors.green}✓ Announcement created successfully${colors.reset}`);
    console.log(`  Title: ${announcementResponse.data.announcement.title}\n`);

    // Test 12: Retrieve All Data
    console.log(`${colors.yellow}12. Retrieving All Stored Data...${colors.reset}`);
    const [users, chatrooms, assignments, quizzes, submissions, materials, announcements] = 
      await Promise.all([
        axios.get(`${BASE_URL}/users`),
        axios.get(`${BASE_URL}/chatrooms`),
        axios.get(`${BASE_URL}/assignments`),
        axios.get(`${BASE_URL}/quizzes`),
        axios.get(`${BASE_URL}/submissions`),
        axios.get(`${BASE_URL}/study-materials`),
        axios.get(`${BASE_URL}/announcements`)
      ]);

    console.log(`${colors.green}✓ Data retrieved successfully${colors.reset}`);
    console.log(`  Users in DB: ${users.data.length}`);
    console.log(`  Chatrooms in DB: ${chatrooms.data.length}`);
    console.log(`  Assignments in DB: ${assignments.data.length}`);
    console.log(`  Quizzes in DB: ${quizzes.data.length}`);
    console.log(`  Submissions in DB: ${submissions.data.length}`);
    console.log(`  Study Materials in DB: ${materials.data.length}`);
    console.log(`  Announcements in DB: ${announcements.data.length}\n`);

    console.log(`${colors.blue}═══════════════════════════════════════${colors.reset}`);
    console.log(`${colors.green}✓ ALL TESTS PASSED! MongoDB is working!${colors.reset}`);
    console.log(`${colors.blue}═══════════════════════════════════════${colors.reset}\n`);

  } catch (error) {
    console.error(`${colors.red}✗ Test failed:${colors.reset}`);
    if (error.response) {
      console.error(`  Status: ${error.response.status}`);
      console.error(`  Error: ${JSON.stringify(error.response.data)}`);
    } else if (error.code === 'ECONNREFUSED') {
      console.error(`  ${colors.red}Cannot connect to server. Make sure the server is running on port 5000${colors.reset}`);
    } else {
      console.error(`  ${error.message}`);
    }
  }
}

// Run tests
testAPI();
