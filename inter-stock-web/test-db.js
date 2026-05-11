import axios from 'axios';

const BASE_URL = 'http://localhost:5000/api';

// Add a delay to ensure server is ready
async function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function testAPI() {
  try {
    console.log('\n=== INTERSTOCK DATABASE TEST ===\n');
    console.log('Waiting for server to be ready...');
    await delay(2000);

    // Test 2: Create User (Teacher)
    console.log('Creating Teacher...');
    const teacherResponse = await axios.post(`${BASE_URL}/users`, {
      firstName: 'Ahmed',
      lastName: 'Khan',
      email: 'ahmed.khan@interstock.edu',
      password: 'SecurePass123!',
      role: 'teacher'
    });
    const teacherId = teacherResponse.data.user.id;
    console.log(`✓ Teacher created: ${teacherResponse.data.user.firstName}\n`);

    // Test 3: Create User (Student)
    console.log('Creating Student...');
    const studentResponse = await axios.post(`${BASE_URL}/users`, {
      firstName: 'Fatima',
      lastName: 'Malik',
      email: 'fatima.malik@interstock.edu',
      password: 'StudentPass123!',
      role: 'student'
    });
    const studentId = studentResponse.data.user.id;
    console.log(`✓ Student created: ${studentResponse.data.user.firstName}\n`);

    // Test 4: Create Chatroom
    console.log('Creating Chatroom...');
    const chatroomResponse = await axios.post(`${BASE_URL}/chatrooms`, {
      name: 'Stock Market Basics',
      description: 'Learn the fundamentals of stock trading',
      teacher: teacherId
    });
    const chatroomId = chatroomResponse.data.chatroom._id;
    console.log(`✓ Chatroom created: ${chatroomResponse.data.chatroom.name}\n`);

    // Test 5: Add Student to Chatroom
    console.log('Adding Student to Chatroom...');
    await axios.post(`${BASE_URL}/chatrooms/${chatroomId}/students/${studentId}`);
    console.log(`✓ Student added to chatroom\n`);

    // Test 6: Create Assignment
    console.log('Creating Assignment...');
    const assignmentResponse = await axios.post(`${BASE_URL}/assignments`, {
      title: 'Understanding Stock Portfolios',
      description: 'Create a portfolio analysis',
      teacher: teacherId,
      dueDate: '2026-02-15',
      content: 'Analyze 5 different stocks and create a balanced portfolio...'
    });
    const assignmentId = assignmentResponse.data.assignment._id;
    console.log(`✓ Assignment created: ${assignmentResponse.data.assignment.title}\n`);

    // Test 7: Create Submission
    console.log('Creating Submission...');
    const submissionResponse = await axios.post(`${BASE_URL}/submissions`, {
      student: studentId,
      assignment: assignmentId,
      content: 'My portfolio analysis with stocks: AAPL, MSFT, GOOGL, AMZN, NVDA...'
    });
    const submissionId = submissionResponse.data.submission._id;
    console.log(`✓ Submission created\n`);

    // Test 8: Grade Submission
    console.log('Grading Submission...');
    await axios.put(`${BASE_URL}/submissions/${submissionId}`, {
      marks: 95,
      feedback: 'Excellent analysis! Great portfolio diversification.'
    });
    console.log(`✓ Submission graded\n`);

    // Test 9: Create Quiz
    console.log('Creating Quiz...');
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
    console.log(`✓ Quiz created: ${quizResponse.data.quiz.title}\n`);

    // Test 10: Create Study Material
    console.log('Creating Study Material...');
    await axios.post(`${BASE_URL}/study-materials`, {
      title: 'Stock Trading Guide - Chapter 1',
      description: 'Introduction to stock trading basics',
      teacher: teacherId,
      content: 'Chapter 1: Understanding the Stock Market...',
      filePath: '/materials/chapter-1.pdf'
    });
    console.log(`✓ Study material created\n`);

    // Test 11: Create Announcement
    console.log('Creating Announcement...');
    await axios.post(`${BASE_URL}/announcements`, {
      title: 'Important: New Trading Rules',
      content: 'The market will be closed on Feb 15 for maintenance.',
      teacher: teacherId,
      chatroom: chatroomId
    });
    console.log(`✓ Announcement created\n`);

    // Test 12: Retrieve All Data
    console.log('Retrieving Data from Database...');
    const users = await axios.get(`${BASE_URL}/users`);
    const chatrooms = await axios.get(`${BASE_URL}/chatrooms`);
    const assignments = await axios.get(`${BASE_URL}/assignments`);
    const quizzes = await axios.get(`${BASE_URL}/quizzes`);
    const submissions = await axios.get(`${BASE_URL}/submissions`);
    const materials = await axios.get(`${BASE_URL}/study-materials`);
    const announcements = await axios.get(`${BASE_URL}/announcements`);

    console.log('\n=== DATABASE VERIFICATION ===\n');
    console.log(`Users in DB: ${users.data.length}`);
    console.log(`Chatrooms in DB: ${chatrooms.data.length}`);
    console.log(`Assignments in DB: ${assignments.data.length}`);
    console.log(`Quizzes in DB: ${quizzes.data.length}`);
    console.log(`Submissions in DB: ${submissions.data.length}`);
    console.log(`Study Materials in DB: ${materials.data.length}`);
    console.log(`Announcements in DB: ${announcements.data.length}`);

    console.log('\n✓ ALL DATA SUCCESSFULLY STORED IN MONGODB!\n');

  } catch (error) {
    console.error('\n✗ Error:', error.message);
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', JSON.stringify(error.response.data, null, 2));
    }
    process.exit(1);
  }
}

testAPI();
