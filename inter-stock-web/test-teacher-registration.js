#!/usr/bin/env node

/**
 * Test script to verify teacher registration saves data to MongoDB
 */

const BASE_URL = 'http://localhost:5000/api';

async function testTeacherRegistration() {
  try {
    console.log('\n========================================');
    console.log('  TEACHER REGISTRATION TEST');
    console.log('========================================\n');

    // Test 1: Create Teacher Account
    console.log('1. Registering Teacher Account...');
    const teacherData = {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@gmail.com',
      password: 'TestPassword123!',
      role: 'teacher'
    };

    const registerRes = await fetch(`${BASE_URL}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(teacherData)
    });

    if (!registerRes.ok) {
      const error = await registerRes.json();
      throw new Error(`Registration failed: ${error.error}`);
    }

    const registerData = await registerRes.json();
    const teacherId = registerData.user.id;

    console.log(`✓ Teacher registered successfully!`);
    console.log(`  Email: ${registerData.user.email}`);
    console.log(`  Name: ${registerData.user.firstName} ${registerData.user.lastName}`);
    console.log(`  Role: ${registerData.user.role}`);
    console.log(`  ID: ${teacherId}\n`);

    // Test 2: Verify Teacher is in Database
    console.log('2. Verifying Teacher in Database...');
    const getAllRes = await fetch(`${BASE_URL}/users`);
    const allUsers = await getAllRes.json();
    
    const teacherInDB = allUsers.find(u => u.email === teacherData.email);
    
    if (!teacherInDB) {
      throw new Error('Teacher not found in database!');
    }

    console.log(`✓ Teacher found in MongoDB!`);
    console.log(`  Total Users in DB: ${allUsers.length}`);
    console.log(`  Found Teacher: ${teacherInDB.firstName} ${teacherInDB.lastName}\n`);

    // Test 3: Get Specific Teacher
    console.log('3. Retrieving Teacher Details...');
    const getTeacherRes = await fetch(`${BASE_URL}/users/${teacherId}`);
    const teacher = await getTeacherRes.json();

    console.log(`✓ Teacher details retrieved:`);
    console.log(`  Name: ${teacher.firstName} ${teacher.lastName}`);
    console.log(`  Email: ${teacher.email}`);
    console.log(`  Role: ${teacher.role}`);
    console.log(`  Created: ${teacher.createdAt}\n`);

    console.log('========================================');
    console.log('✓ ALL TESTS PASSED!');
    console.log('✓ Teacher data is being saved to MongoDB!');
    console.log('========================================\n');

  } catch (error) {
    console.error('\n✗ Test failed:');
    console.error(`  ${error.message}\n`);
    process.exit(1);
  }
}

// Run the test
testTeacherRegistration();
