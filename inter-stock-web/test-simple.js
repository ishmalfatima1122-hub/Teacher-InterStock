const BASE_URL = 'http://localhost:5000/api';

async function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function testAPI() {
  try {
    console.log('\n=== INTERSTOCK DATABASE TEST ===\n');
    console.log('Waiting for server to be ready...');
    await delay(1000);

    // Test 1: Create User (Teacher)
    console.log('Creating Teacher...');
    const teacherRes = await fetch(`${BASE_URL}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName: 'Ahmed',
        lastName: 'Khan',
        email: 'ahmed.khan@interstock.edu',
        password: 'SecurePass123!',
        role: 'teacher'
      })
    });
    
    if (!teacherRes.ok) {
      const error = await teacherRes.text();
      throw new Error(`Teacher creation failed: ${teacherRes.status} - ${error}`);
    }
    
    const teacherData = await teacherRes.json();
    const teacherId = teacherData.user.id;
    console.log(`✓ Teacher created: ${teacherData.user.firstName}\n`);

    // Test 2: Create User (Student)
    console.log('Creating Student...');
    const studentRes = await fetch(`${BASE_URL}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName: 'Fatima',
        lastName: 'Malik',
        email: 'fatima.malik@interstock.edu',
        password: 'StudentPass123!',
        role: 'student'
      })
    });
    
    if (!studentRes.ok) {
      const error = await studentRes.text();
      throw new Error(`Student creation failed: ${studentRes.status} - ${error}`);
    }
    
    const studentData = await studentRes.json();
    const studentId = studentData.user.id;
    console.log(`✓ Student created: ${studentData.user.firstName}\n`);

    // Test 3: Create Chatroom
    console.log('Creating Chatroom...');
    const chatroomRes = await fetch(`${BASE_URL}/chatrooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Stock Market Basics',
        description: 'Learn the fundamentals of stock trading',
        teacher: teacherId
      })
    });
    
    if (!chatroomRes.ok) {
      const error = await chatroomRes.text();
      throw new Error(`Chatroom creation failed: ${chatroomRes.status} - ${error}`);
    }
    
    const chatroomData = await chatroomRes.json();
    const chatroomId = chatroomData.chatroom._id;
    console.log(`✓ Chatroom created: ${chatroomData.chatroom.name}\n`);

    // Test 4: Add Student to Chatroom
    console.log('Adding Student to Chatroom...');
    const addStudentRes = await fetch(`${BASE_URL}/chatrooms/${chatroomId}/students/${studentId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    
    if (!addStudentRes.ok) {
      const error = await addStudentRes.text();
      throw new Error(`Add student failed: ${addStudentRes.status} - ${error}`);
    }
    
    console.log(`✓ Student added to chatroom\n`);

    // Test 5: Create Assignment
    console.log('Creating Assignment...');
    const assignmentRes = await fetch(`${BASE_URL}/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Understanding Stock Portfolios',
        description: 'Create a portfolio analysis',
        teacher: teacherId,
        dueDate: '2026-02-15',
        content: 'Analyze 5 different stocks and create a balanced portfolio...'
      })
    });
    
    if (!assignmentRes.ok) {
      const error = await assignmentRes.text();
      throw new Error(`Assignment creation failed: ${assignmentRes.status} - ${error}`);
    }
    
    const assignmentData = await assignmentRes.json();
    const assignmentId = assignmentData.assignment._id;
    console.log(`✓ Assignment created: ${assignmentData.assignment.title}\n`);

    // Test 6: Create Submission
    console.log('Creating Submission...');
    const submissionRes = await fetch(`${BASE_URL}/submissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        student: studentId,
        assignment: assignmentId,
        content: 'My portfolio analysis with stocks: AAPL, MSFT, GOOGL, AMZN, NVDA...'
      })
    });
    
    if (!submissionRes.ok) {
      const error = await submissionRes.text();
      throw new Error(`Submission creation failed: ${submissionRes.status} - ${error}`);
    }
    
    const submissionData = await submissionRes.json();
    const submissionId = submissionData.submission._id;
    console.log(`✓ Submission created\n`);

    // Test 7: Grade Submission
    console.log('Grading Submission...');
    const gradeRes = await fetch(`${BASE_URL}/submissions/${submissionId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        marks: 95,
        feedback: 'Excellent analysis! Great portfolio diversification.'
      })
    });
    
    if (!gradeRes.ok) {
      const error = await gradeRes.text();
      throw new Error(`Grading failed: ${gradeRes.status} - ${error}`);
    }
    
    console.log(`✓ Submission graded\n`);

    // Test 8: Create Quiz
    console.log('Creating Quiz...');
    const quizRes = await fetch(`${BASE_URL}/quizzes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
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
      })
    });
    
    if (!quizRes.ok) {
      const error = await quizRes.text();
      throw new Error(`Quiz creation failed: ${quizRes.status} - ${error}`);
    }
    
    const quizData = await quizRes.json();
    console.log(`✓ Quiz created: ${quizData.quiz.title}\n`);

    // Test 9: Create Study Material
    console.log('Creating Study Material...');
    const materialRes = await fetch(`${BASE_URL}/study-materials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Stock Trading Guide - Chapter 1',
        description: 'Introduction to stock trading basics',
        teacher: teacherId,
        content: 'Chapter 1: Understanding the Stock Market...',
        filePath: '/materials/chapter-1.pdf'
      })
    });
    
    if (!materialRes.ok) {
      const error = await materialRes.text();
      throw new Error(`Study material creation failed: ${materialRes.status} - ${error}`);
    }
    
    console.log(`✓ Study material created\n`);

    // Test 10: Create Announcement
    console.log('Creating Announcement...');
    const announcementRes = await fetch(`${BASE_URL}/announcements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Important: New Trading Rules',
        content: 'The market will be closed on Feb 15 for maintenance.',
        teacher: teacherId,
        chatroom: chatroomId
      })
    });
    
    if (!announcementRes.ok) {
      const error = await announcementRes.text();
      throw new Error(`Announcement creation failed: ${announcementRes.status} - ${error}`);
    }
    
    console.log(`✓ Announcement created\n`);

    // Test 11: Verify Data in Database
    console.log('Retrieving Data from Database...');
    const usersRes = await fetch(`${BASE_URL}/users`);
    const chatroomsRes = await fetch(`${BASE_URL}/chatrooms`);
    const assignmentsRes = await fetch(`${BASE_URL}/assignments`);
    const quizzesRes = await fetch(`${BASE_URL}/quizzes`);
    const submissionsRes = await fetch(`${BASE_URL}/submissions`);
    const materialsRes = await fetch(`${BASE_URL}/study-materials`);
    const announcementsRes = await fetch(`${BASE_URL}/announcements`);

    const users = await usersRes.json();
    const chatrooms = await chatroomsRes.json();
    const assignments = await assignmentsRes.json();
    const quizzes = await quizzesRes.json();
    const submissions = await submissionsRes.json();
    const materials = await materialsRes.json();
    const announcements = await announcementsRes.json();

    console.log('\n=== DATABASE VERIFICATION ===\n');
    console.log(`Users in DB: ${users.length}`);
    console.log(`Chatrooms in DB: ${chatrooms.length}`);
    console.log(`Assignments in DB: ${assignments.length}`);
    console.log(`Quizzes in DB: ${quizzes.length}`);
    console.log(`Submissions in DB: ${submissions.length}`);
    console.log(`Study Materials in DB: ${materials.length}`);
    console.log(`Announcements in DB: ${announcements.length}`);

    console.log('\n✓ ALL DATA SUCCESSFULLY STORED IN MONGODB!\n');
    console.log('=== SUCCESS ===\n');

  } catch (error) {
    console.error('\n✗ Error:', error.message);
    process.exit(1);
  }
}

testAPI();
