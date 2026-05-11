import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import dns from 'dns';
import path from 'path';
import { fileURLToPath } from 'url';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';

// Get the directory of the current file
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, 'test.env') });

// Some local DNS resolvers block SRV queries used by mongodb+srv.
// Force public resolvers to improve Atlas connectivity.
dns.setServers(['8.8.8.8', '1.1.1.1']);

const app = express();
// 1. Wrap your Express app with an HTTP server
const server = http.createServer(app);

// 2. Attach Socket.IO to that server
const io = new Server(server, {
  cors: {
    origin: "*", // Allows your React frontend to connect
    methods: ["GET", "POST"]
  }
});

// 3. The Real-Time Chat Logic
io.on('connection', (socket) => {
  console.log(`📡 A user connected to WebSockets: ${socket.id}`);

  // ── Join a personal notification channel ────────────────────────
  socket.on('join_user_room', (userId) => {
    socket.join(`user_${userId}`);
    console.log(`Socket ${socket.id} joined personal room: user_${userId}`);
  });

  // ── Join a chatroom channel ──────────────────────────────────────
  socket.on('join_room', (roomId) => {
    socket.join(roomId);
    console.log(`Socket ${socket.id} joined room: ${roomId}`);
  });

  // ── Student sends a message (persisted to DB) ────────────────────
  socket.on('send_message', async (messageData) => {
    try {
      // Abort if room is muted
      const chatroom = await Chatroom.findById(messageData.room);
      if (chatroom?.isMuted) {
        socket.emit('error_event', { message: 'This room is currently muted by the teacher.' });
        return;
      }

      const saved = await Message.create({
        room: messageData.room,
        senderName: messageData.senderName,
        senderId: messageData.senderId,
        content: messageData.content,
      });

      const payload = {
        _id: saved._id.toString(),
        room: saved.room,
        senderName: saved.senderName,
        senderId: saved.senderId,
        content: saved.content,
        isPinned: saved.isPinned,
        isDeleted: saved.isDeleted,
        createdAt: saved.createdAt,
      };

      // Broadcast to ALL in the room (including sender)
      io.to(messageData.room).emit('receive_message', payload);
    } catch (err) {
      console.error('send_message error:', err.message);
    }
  });

  // ── Teacher: Delete a message for everyone ───────────────────────
  socket.on('delete_message', async ({ messageId, room }) => {
    try {
      await Message.findByIdAndUpdate(messageId, { isDeleted: true });
      io.to(room).emit('message_deleted', { messageId });
      console.log(`🗑  Message ${messageId} deleted from room ${room}`);
    } catch (err) {
      console.error('delete_message error:', err.message);
    }
  });

  // ── Teacher: Pin / unpin a message ──────────────────────────────
  socket.on('pin_message', async ({ messageId, room, pin }) => {
    try {
      const updated = await Message.findByIdAndUpdate(
        messageId,
        { isPinned: pin },
        { new: true }
      );
      io.to(room).emit('message_pinned', {
        messageId,
        isPinned: updated.isPinned,
        content: updated.content,
        senderName: updated.senderName,
      });
      console.log(`📌 Message ${messageId} pinned=${pin} in room ${room}`);
    } catch (err) {
      console.error('pin_message error:', err.message);
    }
  });

  // ── Teacher: Mute / unmute the entire room ───────────────────────
  socket.on('mute_room', async ({ room, mute }) => {
    try {
      await Chatroom.findByIdAndUpdate(room, { isMuted: mute });
      io.to(room).emit('room_muted', { isMuted: mute });
      console.log(`🔇 Room ${room} muted=${mute}`);
    } catch (err) {
      console.error('mute_room error:', err.message);
    }
  });

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;
const JWT_SECRET = process.env.JWT_SECRET || 'Jawad_InterStock_FYP@2024#xK9mP2qL7nR5!zW3';

// ==================== Nodemailer Transporter ====================
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// In-memory OTP store: email -> { otp, expiresAt }
const otpStore = new Map();

// Middleware
app.use(cors());
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// ==================== JWT Auth Middleware ====================
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: No token provided' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Unauthorized: Invalid or expired token' });
  }
};

// MongoDB Connection
mongoose.connect(MONGO_URI, {
  serverApi: {
    version: '1',
    strict: true,
    deprecationErrors: true,
  }
})
  .then(() => {
    console.log('✓ Connected to MongoDB successfully!');
  })
  .catch((error) => {
    console.error('✗ MongoDB connection failed:', error);
    process.exit(1);
  });

// ==================== Schemas ====================

// User Schema
const userSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['teacher', 'student'], required: true },
  profilePhoto: { type: String, default: '' },
  phone: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Chatroom Schema
const chatroomSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  students: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  isMuted: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

// Message Schema
const messageSchema = new mongoose.Schema({
  room: { type: String, required: true },      // chatroom._id as string
  senderName: { type: String, required: true },
  senderId: { type: String, required: true },
  content: { type: String, required: true },
  isPinned: { type: Boolean, default: false },
  isDeleted: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

// Assignment Schema
const assignmentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  dueDate: { type: Date, required: true },
  content: { type: String },
  fileName: { type: String, default: '' },
  fileType: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

// Quiz Schema
const quizSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  fileName: { type: String, default: '' },
  fileType: { type: String, default: '' },
  content: { type: String, default: '' },   // base64 encoded file data
  questions: [{
    questionText: String,
    options: [String],
    correctAnswer: Number,
  }],
  createdAt: { type: Date, default: Date.now },
});

// Question bank used to generate random MCQs for teacher quizzes.
const questionBankSchema = new mongoose.Schema({
  question: { type: String, required: true, trim: true },
  options: {
    A: { type: String, required: true, trim: true },
    B: { type: String, required: true, trim: true },
    C: { type: String, required: true, trim: true },
    D: { type: String, required: true, trim: true },
  },
  answer: { type: String, required: true, enum: ['A', 'B', 'C', 'D'] },
  explanation: { type: String, default: '' },
  difficulty: { type: String, default: 'medium', enum: ['easy', 'medium', 'hard'] },
  sourceDataset: { type: String, default: '' },
  sourceSplit: { type: String, default: '' },
  sourceIndex: { type: Number, default: null },
  createdAt: { type: Date, default: Date.now },
});

// Submission Schema
const submissionSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  assignment: { type: mongoose.Schema.Types.ObjectId, ref: 'Assignment', required: true },
  content: { type: String, required: true },
  submittedAt: { type: Date, default: Date.now },
  marks: { type: Number },
  feedback: { type: String },
  gradedAt: { type: Date, default: null },
});

// Study Material Schema
const studyMaterialSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String },
  filePath: { type: String },
  fileType: { type: String, default: 'pdf' },
  createdAt: { type: Date, default: Date.now },
});

// Announcement Schema
const announcementSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, required: true },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  chatroom: { type: mongoose.Schema.Types.ObjectId, ref: 'Chatroom' },
  createdAt: { type: Date, default: Date.now },
});

// ==================== Notification Schema ====================
// Unified schema — shared with student backend (same InterstockDB).
// Student backend queries: { recipientId: null } for broadcasts, { recipientId: <id> } for personal
// Teacher backend queries: { recipient: <teacherId> } for submission alerts
const notificationSchema = new mongoose.Schema({
  // Teacher-side fields (teacher bell reads these)
  recipient:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  sender:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  // Student-side fields (student backend queries these)
  recipientId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }, // null = broadcast to ALL
  studentId:    { type: String, default: null },   // legacy compat
  teacherName:  { type: String, default: '' },
  // Common fields
  type:         { type: String, enum: ['announcement', 'material', 'assignment', 'quiz', 'submission', 'submissionassignment', 'submissionquiz'], required: true },
  title:        { type: String, required: true },
  message:      { type: String, required: true },
  link:         { type: String, default: '' },
  isRead:       { type: Boolean, default: false },
  createdAt:    { type: Date, default: Date.now },
});

// ==================== Models ====================
const User = mongoose.model('User', userSchema);
const Chatroom = mongoose.model('Chatroom', chatroomSchema);
const Message = mongoose.model('Message', messageSchema);
const Assignment = mongoose.model('Assignment', assignmentSchema);
const Quiz = mongoose.model('Quiz', quizSchema);
const QuestionBank = mongoose.model('QuestionBank', questionBankSchema, 'quiz_question_bank');
const Submission = mongoose.model('Submission', submissionSchema);
const StudyMaterial = mongoose.model('StudyMaterial', studyMaterialSchema);
const Announcement = mongoose.model('Announcement', announcementSchema);
const Notification = mongoose.model('Notification', notificationSchema);

// ==================== Notification Utility ====================
/**
 * createNotification – persists a notification to MongoDB AND emits a real-time
 * Socket.IO event to the specific recipient.
 *
 * For teacher-to-student BROADCASTS (assignment/quiz/material/announcement):
 *   - recipientId = individual student _id (we loop over all students)
 *   - studentId is set to null  →  student backend's query {studentId: null} will match
 *
 * For student-to-teacher SUBMISSIONS:
 *   - recipientId = teacher _id
 *   - studentId = String(submittingStudentId)
 *
 * @param {string|ObjectId} recipientId  ObjectId of the user who receives the alert
 * @param {string|ObjectId} senderId      ObjectId of the triggering user
 * @param {string}  type                  'announcement'|'material'|'assignment'|'quiz'|'submission'
 * @param {string}  title
 * @param {string}  message
 * @param {string}  [link]
 * @param {string}  [teacherName]         Teacher display name (for student-side display)
 * @param {string}  [studentId]           String studentId for submission notifications (null for broadcasts)
 */
const createNotification = async (
  recipientId, senderId, type, title, message,
  link = '', teacherName = '', studentId = null
) => {
  try {
    const notif = await Notification.create({
      recipient:   recipientId,   // teacher bell queries { recipient: teacherId }
      recipientId: recipientId,   // ✅ dual-write so student backend can also query by recipientId
      sender:      senderId,
      studentId:   studentId,
      teacherName: teacherName,
      type, title, message, link,
    });
    // Real-time push to the specific user's personal room
    if (recipientId) {
      io.to(`user_${recipientId}`).emit('new_notification', {
        _id:       notif._id,
        id:        notif._id,
        type:      notif.type,
        title:     notif.title,
        message:   notif.message,
        link:      notif.link,
        teacherName: notif.teacherName,
        isRead:    notif.isRead,
        time:      'Just now',
        createdAt: notif.createdAt,
      });
    }
    return notif;
  } catch (err) {
    console.error('createNotification error:', err.message);
  }
};

/**
 * createBroadcastNotification – creates ONE notification record visible to ALL students.
 * studentId=null means the student backend query {studentId: null} will match it for everyone.
 * Emits real-time via Socket.IO to the 'all_students' broadcast room.
 */
const createBroadcastNotification = async (senderId, type, title, message, link = '', teacherName = '') => {
  try {
    const notif = await Notification.create({
      recipient:   null,
      sender:      senderId,
      studentId:   null,    // null = visible to every student (old schema compat)
      recipientId: null,    // null = broadcast — matches student backend query { recipientId: null }
      teacherName: teacherName,
      type, title, message, link,
    });
    // Broadcast to every connected student via a shared room
    io.emit('new_notification', {
      _id:       notif._id,
      id:        notif._id,
      type:      notif.type,
      title:     notif.title,
      message:   notif.message,
      link:      notif.link,
      teacherName: notif.teacherName,
      isRead:    false,
      time:      'Just now',
      createdAt: notif.createdAt,
    });
    return notif;
  } catch (err) {
    console.error('createBroadcastNotification error:', err.message);
  }
};

// ==================== Routes ====================

// Health Check
app.get('/api/health', (req, res) => {
  res.status(200).json({ message: 'Server is running!' });
});

// ==================== OTP Routes ====================

// Send OTP to email
app.post('/api/send-otp', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required' });

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 5 * 60 * 1000; // 10 minutes

    // Store OTP server-side
    otpStore.set(email, { otp, expiresAt });

    // Send email
    await transporter.sendMail({
      from: `"InterStock" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Your InterStock Registration OTP',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 32px; border: 1px solid #e5e7eb; border-radius: 12px;">
          <h2 style="color: #4F46E5; margin-bottom: 8px;">InterStock</h2>
          <p style="color: #374151;">Your One-Time Password (OTP) for registration is:</p>
          <div style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #4F46E5; text-align: center; padding: 24px 0;">${otp}</div>
          <p style="color: #6B7280; font-size: 13px;">This OTP expires in <strong>10 minutes</strong>. Do not share it with anyone.</p>
        </div>
      `,
    });

    res.status(200).json({ message: 'OTP sent successfully' });
  } catch (error) {
    console.error('Send OTP error:', error);
    res.status(500).json({ error: 'Failed to send OTP', details: error.message });
  }
});

// Verify OTP
app.post('/api/verify-otp', (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ error: 'Email and OTP are required' });

    const record = otpStore.get(email);

    if (!record) return res.status(400).json({ error: 'No OTP found for this email. Please request a new one.' });
    if (Date.now() > record.expiresAt) {
      otpStore.delete(email);
      return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
    }
    if (record.otp !== otp) return res.status(400).json({ error: 'Invalid OTP. Please try again.' });

    // OTP valid — remove from store
    otpStore.delete(email);
    res.status(200).json({ message: 'OTP verified successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to verify OTP', details: error.message });
  }
});

// ==================== User Routes ====================

// Create User (Register)
app.post('/api/users', async (req, res) => {
  try {
    const { firstName, lastName, email, password, role } = req.body;

    // Validate required fields
    if (!firstName || !lastName || !email || !password || !role) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Create new user
    const user = new User({ firstName, lastName, email, password, role });
    await user.save();

    res.status(201).json({
      message: 'User created successfully',
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create user', details: error.message });
  }
});

// Get All Users
app.get('/api/users', async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users', details: error.message });
  }
});

// Get User by ID
app.get('/api/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch user', details: error.message });
  }
});

// Check if User Exists by Email
app.get('/api/users/check-email/:email', async (req, res) => {
  try {
    const email = req.params.email;
    const user = await User.findOne({ email }).select('role');

    if (user) {
      res.status(200).json({ exists: true, role: user.role });
    } else {
      res.status(200).json({ exists: false });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to check email', details: error.message });
  }
});

// Login User
app.post('/api/users/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Find user by email
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Check password (Note: In production, use bcrypt for hashed passwords)
    if (user.password !== password) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Sign JWT token
    const token = jwt.sign(
      { id: user._id, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(200).json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        profilePhoto: user.profilePhoto || '',
        phone: user.phone || '',
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Login failed', details: error.message });
  }
});

// Update User Profile Photo (protected)
app.put('/api/users/:id/profile-photo', authenticate, async (req, res) => {
  try {
    const { profilePhoto } = req.body;

    if (!profilePhoto) {
      return res.status(400).json({ error: 'Profile photo is required' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { profilePhoto, updatedAt: Date.now() },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.status(200).json({
      message: 'Profile photo updated successfully',
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        profilePhoto: user.profilePhoto,
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update profile photo', details: error.message });
  }
});

// Update User Profile (name, phone) (protected)
app.put('/api/users/:id', authenticate, async (req, res) => {
  try {
    const { firstName, lastName, phone } = req.body;

    const updateData = { updatedAt: Date.now() };
    if (firstName !== undefined) updateData.firstName = firstName;
    if (lastName !== undefined) updateData.lastName = lastName;
    if (phone !== undefined) updateData.phone = phone;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.status(200).json({
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        profilePhoto: user.profilePhoto,
        phone: user.phone || '',
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update profile', details: error.message });
  }
});

// Change Password (protected)
app.put('/api/users/:id/password', authenticate, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.password !== currentPassword) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    user.password = newPassword;
    user.updatedAt = Date.now();
    await user.save();

    res.status(200).json({ message: 'Password changed successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to change password', details: error.message });
  }
});

// Delete User Account (protected)
app.delete('/api/users/:id', authenticate, async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.status(200).json({ message: 'Account deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete account', details: error.message });
  }
});

// Reset Password by Email (unauthenticated — forgot password flow)
app.post('/api/users/reset-password', async (req, res) => {
  try {
    const { email, newPassword } = req.body;

    if (!email || !newPassword) {
      return res.status(400).json({ error: 'Email and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'No account found with this email' });
    }

    user.password = newPassword;
    user.updatedAt = Date.now();
    await user.save();

    res.status(200).json({ message: 'Password reset successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to reset password', details: error.message });
  }
});

// ==================== Chatroom Routes ====================

// Create Chatroom
app.post('/api/chatrooms', authenticate, async (req, res) => {
  try {
    const { name, description, teacher } = req.body;

    if (!name || !teacher) {
      return res.status(400).json({ error: 'Name and teacher ID are required' });
    }

    const chatroom = new Chatroom({ name, description, teacher, students: [] });
    await chatroom.save();
    await chatroom.populate('teacher', 'firstName lastName email');

    res.status(201).json({
      message: 'Chatroom created successfully',
      chatroom
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create chatroom', details: error.message });
  }
});

// Get All Chatrooms (optionally filter by teacher)
app.get('/api/chatrooms', async (req, res) => {
  try {
    const filter = {};
    if (req.query.teacher) filter.teacher = req.query.teacher;
    const chatrooms = await Chatroom.find(filter)
      .populate('teacher', 'firstName lastName email')
      .populate('students', 'firstName lastName email')
      .sort({ createdAt: -1 });
    res.status(200).json(chatrooms);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch chatrooms', details: error.message });
  }
});

// Get Chatroom by ID
app.get('/api/chatrooms/:id', async (req, res) => {
  try {
    const chatroom = await Chatroom.findById(req.params.id)
      .populate('teacher', 'firstName lastName email')
      .populate('students', 'firstName lastName email');
    if (!chatroom) {
      return res.status(404).json({ error: 'Chatroom not found' });
    }
    res.status(200).json(chatroom);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch chatroom', details: error.message });
  }
});

// Update Chatroom
app.put('/api/chatrooms/:id', authenticate, async (req, res) => {
  try {
    const { name, description } = req.body;
    const chatroom = await Chatroom.findByIdAndUpdate(
      req.params.id,
      { name, description },
      { new: true }
    ).populate('teacher', 'firstName lastName email');

    if (!chatroom) {
      return res.status(404).json({ error: 'Chatroom not found' });
    }

    res.status(200).json({ message: 'Chatroom updated successfully', chatroom });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update chatroom', details: error.message });
  }
});

// Delete Chatroom
app.delete('/api/chatrooms/:id', authenticate, async (req, res) => {
  try {
    const chatroom = await Chatroom.findByIdAndDelete(req.params.id);
    if (!chatroom) {
      return res.status(404).json({ error: 'Chatroom not found' });
    }
    res.status(200).json({ message: 'Chatroom deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete chatroom', details: error.message });
  }
});

// ==================== Message Routes ====================

// Get message history for a chatroom (excluding hard-deleted)
app.get('/api/chatrooms/:id/messages', async (req, res) => {
  try {
    const messages = await Message.find({
      room: req.params.id,
      isDeleted: false,
    }).sort({ createdAt: 1 }).limit(200);
    res.status(200).json(messages);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch messages', details: error.message });
  }
});

// Hard delete a message via REST (teacher)
app.delete('/api/messages/:id', authenticate, async (req, res) => {
  try {
    await Message.findByIdAndUpdate(req.params.id, { isDeleted: true });
    res.status(200).json({ message: 'Message deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete message', details: error.message });
  }
});

// Add Student to Chatroom
app.post('/api/chatrooms/:chatroomId/students/:studentId', authenticate, async (req, res) => {
  try {
    const chatroom = await Chatroom.findById(req.params.chatroomId);
    if (!chatroom) {
      return res.status(404).json({ error: 'Chatroom not found' });
    }

    if (!chatroom.students.includes(req.params.studentId)) {
      chatroom.students.push(req.params.studentId);
      await chatroom.save();
    }

    await chatroom.populate('students', 'firstName lastName email');
    res.status(200).json({ message: 'Student added successfully', chatroom });
  } catch (error) {
    res.status(500).json({ error: 'Failed to add student', details: error.message });
  }
});

// ==================== Assignment Routes ====================

// Create Assignment
app.post('/api/assignments', authenticate, async (req, res) => {
  try {
    const { title, description, teacher, dueDate, content, fileName, fileType } = req.body;

    if (!title || !teacher || !dueDate) {
      return res.status(400).json({ error: 'Title, teacher ID, and due date are required' });
    }

    const assignment = new Assignment({ title, description, teacher, dueDate, content, fileName, fileType });
    await assignment.save();
    await assignment.populate('teacher', 'firstName lastName email');

    // ONE broadcast notification visible to all students (avoids duplicates)
    const tName = `${assignment.teacher.firstName} ${assignment.teacher.lastName}`;
    await createBroadcastNotification(
      teacher, 'assignment',
      'New Assignment Posted',
      `"${title}" has been posted by ${tName}`,
      '/assignments',
      tName
    );

    res.status(201).json({
      message: 'Assignment created successfully',
      assignment
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create assignment', details: error.message });
  }
});

// Get Assignments (optionally filter by teacher)
app.get('/api/assignments', async (req, res) => {
  try {
    const filter = {};
    if (req.query.teacher) filter.teacher = req.query.teacher;
    const assignments = await Assignment.find(filter)
      .populate('teacher', 'firstName lastName email')
      .sort({ createdAt: -1 });
    res.status(200).json(assignments);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch assignments', details: error.message });
  }
});

// Get Assignment by ID
app.get('/api/assignments/:id', async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id)
      .populate('teacher', 'firstName lastName email');
    if (!assignment) {
      return res.status(404).json({ error: 'Assignment not found' });
    }
    res.status(200).json(assignment);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch assignment', details: error.message });
  }
});

// Delete Assignment
app.delete('/api/assignments/:id', authenticate, async (req, res) => {
  try {
    const assignment = await Assignment.findByIdAndDelete(req.params.id);
    if (!assignment) {
      return res.status(404).json({ error: 'Assignment not found' });
    }
    res.status(200).json({ message: 'Assignment deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete assignment', details: error.message });
  }
});

// ==================== Quiz Routes ====================

app.get('/api/quizzes/generate', async (req, res) => {
  try {
    const requestedCount = Number.parseInt(req.query.count, 10);
    const count = Number.isFinite(requestedCount) ? Math.min(Math.max(requestedCount, 1), 50) : 10;
    const availableCount = await QuestionBank.estimatedDocumentCount();

    if (!availableCount) {
      return res.status(404).json({
        error: 'Question bank is empty. Seed the quiz_question_bank collection first.',
      });
    }

    const sampleSize = Math.min(count, availableCount);
    const questions = await QuestionBank.aggregate([
      { $sample: { size: sampleSize } },
    ]);

    res.status(200).json({
      requestedCount: count,
      count: questions.length,
      questions,
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to generate quiz questions',
      details: error.message,
    });
  }
});

// Create Quiz
app.post('/api/quizzes', authenticate, async (req, res) => {
  try {
    const { title, description, teacher, questions, fileName, fileType, content } = req.body;

    if (!title || !teacher) {
      return res.status(400).json({ error: 'Title and teacher ID are required' });
    }

    const quiz = new Quiz({ title, description, teacher, questions: questions || [], fileName, fileType, content: content || '' });
    await quiz.save();
    await quiz.populate('teacher', 'firstName lastName email');

    // ONE broadcast notification visible to all students (avoids duplicates)
    const tName = `${quiz.teacher.firstName} ${quiz.teacher.lastName}`;
    await createBroadcastNotification(
      teacher, 'quiz',
      'New Quiz Posted',
      `"${title}" quiz has been posted by ${tName}`,
      '/quiz-home',
      tName
    );

    res.status(201).json({
      message: 'Quiz created successfully',
      quiz
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create quiz', details: error.message });
  }
});

// Get Quizzes (optionally filter by teacher)
app.get('/api/quizzes', async (req, res) => {
  try {
    const filter = {};
    if (req.query.teacher) filter.teacher = req.query.teacher;
    const quizzes = await Quiz.find(filter)
      .populate('teacher', 'firstName lastName email')
      .sort({ createdAt: -1 });
    res.status(200).json(quizzes);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch quizzes', details: error.message });
  }
});

// Get Quiz by ID
app.get('/api/quizzes/:id', async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id)
      .populate('teacher', 'firstName lastName email');
    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }
    res.status(200).json(quiz);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch quiz', details: error.message });
  }
});

// Delete Quiz
app.delete('/api/quizzes/:id', authenticate, async (req, res) => {
  try {
    const quiz = await Quiz.findByIdAndDelete(req.params.id);
    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }
    res.status(200).json({ message: 'Quiz deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete quiz', details: error.message });
  }
});

// ==================== Submission Routes ====================

// Create Submission
app.post('/api/submissions', authenticate, async (req, res) => {
  try {
    const { student, assignment, content } = req.body;

    if (!student || !assignment || !content) {
      return res.status(400).json({ error: 'Student ID, assignment ID, and content are required' });
    }

    const submission = new Submission({ student, assignment, content });
    await submission.save();
    await submission.populate('student', 'firstName lastName email');
    await submission.populate('assignment', 'title teacher');

    // Notify the assignment's teacher
    const teacherId = submission.assignment?.teacher;
    if (teacherId) {
      const studentName = `${submission.student.firstName} ${submission.student.lastName}`;
      const assignTitle = submission.assignment.title;
      await createNotification(
        teacherId,                          // recipient = teacher
        student,                            // sender = student
        'submission',
        'New Submission Received',
        `${studentName} submitted "${assignTitle}"`,
        '/teacher-check-submissions',
        '',                                 // teacherName not needed for teacher-side notification
        String(student)                     // studentId = student's id (targeted, not broadcast)
      );
    }

    res.status(201).json({
      message: 'Submission created successfully',
      submission
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create submission', details: error.message });
  }
});

// Get All Submissions
app.get('/api/submissions', async (req, res) => {
  try {
    const submissions = await Submission.find()
      .populate('student', 'firstName lastName email')
      .populate('assignment', 'title');
    res.status(200).json(submissions);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch submissions', details: error.message });
  }
});

// Get Submissions by Assignment
app.get('/api/submissions/assignment/:assignmentId', async (req, res) => {
  try {
    const submissions = await Submission.find({ assignment: req.params.assignmentId })
      .populate('student', 'firstName lastName email')
      .populate('assignment', 'title');
    res.status(200).json(submissions);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch submissions', details: error.message });
  }
});

// Grade Submission
app.put('/api/submissions/:id', authenticate, async (req, res) => {
  try {
    const { marks, feedback } = req.body;
    const submission = await Submission.findByIdAndUpdate(
      req.params.id,
      { marks, feedback, gradedAt: new Date() },
      { new: true }
    )
      .populate('student', 'firstName lastName email')
      .populate('assignment', 'title teacher');

    if (!submission) {
      return res.status(404).json({ error: 'Submission not found' });
    }

    // ── Notify the student that their assignment has been graded ──
    try {
      const studentId = submission.student._id;
      const teacherId = submission.assignment?.teacher;
      const assignTitle = submission.assignment?.title || 'your assignment';
      const feedbackSnippet = feedback ? ` — "${feedback.substring(0, 60)}${feedback.length > 60 ? '...' : ''}"` : '';

      // Fetch teacher name for the notification display
      let teacherName = 'Your Teacher';
      if (teacherId) {
        const teacher = await User.findById(teacherId).select('firstName lastName');
        if (teacher) teacherName = `${teacher.firstName} ${teacher.lastName}`;
      }

      await createNotification(
        studentId,          // recipient = the student
        teacherId || req.user.id,  // sender = the teacher
        'assignment',       // reuse 'assignment' type so student notification page shows it
        'Assignment Graded',
        `${teacherName} graded "${assignTitle}": ${marks}/100${feedbackSnippet}`,
        '/assignments',
        teacherName,
        null                // null studentId = not a broadcast, but a targeted personal notification
      );
    } catch (notifErr) {
      // Don't fail the grading if notification fails
      console.error('Grade notification error:', notifErr.message);
    }

    res.status(200).json({
      message: 'Submission graded successfully',
      submission
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to grade submission', details: error.message });
  }
});

// ==================== Study Material Routes ====================

// Create Study Material
app.post('/api/study-materials', authenticate, async (req, res) => {
  try {
    const { title, description, teacher, content, filePath, fileType } = req.body;

    if (!title || !teacher) {
      return res.status(400).json({ error: 'Title and teacher ID are required' });
    }

    const material = new StudyMaterial({ title, description, teacher, content, filePath, fileType });
    await material.save();
    await material.populate('teacher', 'firstName lastName email');

    // ONE broadcast notification visible to all students (avoids duplicates)
    const tName = `${material.teacher.firstName} ${material.teacher.lastName}`;
    await createBroadcastNotification(
      teacher, 'material',
      'New Study Material Uploaded',
      `"${title}" has been uploaded by ${tName}`,
      '/study-materials',
      tName
    );

    res.status(201).json({
      message: 'Study material created successfully',
      material
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create study material', details: error.message });
  }
});

// Get Study Materials (optionally filter by teacher)
app.get('/api/study-materials', async (req, res) => {
  try {
    const filter = {};
    if (req.query.teacher) filter.teacher = req.query.teacher;
    const materials = await StudyMaterial.find(filter)
      .populate('teacher', 'firstName lastName email')
      .sort({ createdAt: -1 });
    res.status(200).json(materials);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch study materials', details: error.message });
  }
});

// Get Study Material by ID
app.get('/api/study-materials/:id', async (req, res) => {
  try {
    const material = await StudyMaterial.findById(req.params.id)
      .populate('teacher', 'firstName lastName email');
    if (!material) {
      return res.status(404).json({ error: 'Study material not found' });
    }
    res.status(200).json(material);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch study material', details: error.message });
  }
});

// Delete Study Material
app.delete('/api/study-materials/:id', authenticate, async (req, res) => {
  try {
    const material = await StudyMaterial.findByIdAndDelete(req.params.id);
    if (!material) {
      return res.status(404).json({ error: 'Study material not found' });
    }
    res.status(200).json({ message: 'Study material deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete study material', details: error.message });
  }
});

// ==================== Announcement Routes ====================

// Create Announcement
app.post('/api/announcements', authenticate, async (req, res) => {
  try {
    const { title, content, teacher, chatroom } = req.body;

    if (!title || !content || !teacher) {
      return res.status(400).json({ error: 'Title, content, and teacher ID are required' });
    }

    const announcement = new Announcement({ title, content, teacher, chatroom });
    await announcement.save();
    await announcement.populate('teacher', 'firstName lastName email');
    if (chatroom) {
      await announcement.populate('chatroom', 'name');
    }

    // ONE broadcast notification visible to ALL students (no per-student loop = no duplicates)
    // createBroadcastNotification sets recipientId: null which matches the student backend's query
    const preview = `${content.substring(0, 80)}${content.length > 80 ? '...' : ''}`;
    const tName = `${announcement.teacher.firstName} ${announcement.teacher.lastName}`;
    await createBroadcastNotification(
      teacher, 'announcement',
      title,
      `${tName}: ${preview}`,
      '/chat-room',
      tName
    );

    res.status(201).json({
      message: 'Announcement created successfully',
      announcement
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create announcement', details: error.message });
  }
});

// Get All Announcements
app.get('/api/announcements', async (req, res) => {
  try {
    const announcements = await Announcement.find()
      .populate('teacher', 'firstName lastName email')
      .populate('chatroom', 'name');
    res.status(200).json(announcements);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch announcements', details: error.message });
  }
});

// Get Announcements by Chatroom
app.get('/api/announcements/chatroom/:chatroomId', async (req, res) => {
  try {
    const announcements = await Announcement.find({ chatroom: req.params.chatroomId })
      .populate('teacher', 'firstName lastName email');
    res.status(200).json(announcements);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch announcements', details: error.message });
  }
});

// ==================== Notification Routes ====================

// POST /api/internal/teacher-notification  — called by student backend when student submits
// Protected by shared secret (same JWT_SECRET) via x-internal-secret header
app.post('/api/internal/teacher-notification', async (req, res) => {
  const secret = req.headers['x-internal-secret'];
  if (!secret || secret !== JWT_SECRET) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  try {
    const { type, title, message, link, studentId, studentName } = req.body;
    // Notify ALL teachers in the DB
    const teachers = await User.find({ role: 'teacher' }).select('_id');
    await Promise.all(
      teachers.map((t) =>
        createNotification(
          t._id,          // recipient = teacher
          null,           // sender (unknown from student backend context)
          type || 'submission',
          title,
          message,
          link || '/teacher-check-submissions',
          '',
          studentId || null
        )
      )
    );
    res.status(201).json({ success: true, notified: teachers.length });
  } catch (error) {
    console.error('Internal teacher-notification error:', error.message);
    res.status(500).json({ error: 'Failed to create teacher notification' });
  }
});

// GET /api/notifications  — fetch all notifications for the logged-in user (newest first)
// Queries BOTH `recipient` and `recipientId` to catch legacy + new records.
app.get('/api/notifications', authenticate, async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);
    const notifications = await Notification.find({
      // Match records where this teacher is the targeted recipient
      // (submission notifications use `recipient` field)
      $or: [
        { recipient: userId },
        { recipientId: userId },
      ],
      // Exclude student-only broadcast records (those have null/missing recipient)
      type: 'submission',
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('sender', 'firstName lastName');
    res.status(200).json(notifications);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch notifications', details: error.message });
  }
});

// GET /api/notifications/unread-count  — quick badge count
app.get('/api/notifications/unread-count', authenticate, async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);
    const count = await Notification.countDocuments({
      $or: [{ recipient: userId }, { recipientId: userId }],
      type: 'submission',
      isRead: false,
    });
    res.status(200).json({ count });
  } catch (error) {
    res.status(500).json({ error: 'Failed to count notifications', details: error.message });
  }
});

// PUT /api/notifications/:id/read  — mark a single notification as read
app.put('/api/notifications/:id/read', authenticate, async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);
    const notif = await Notification.findOneAndUpdate(
      { _id: req.params.id, $or: [{ recipient: userId }, { recipientId: userId }] },
      { isRead: true },
      { new: true }
    );
    if (!notif) return res.status(404).json({ error: 'Notification not found' });
    res.status(200).json({ message: 'Marked as read', notification: notif });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update notification', details: error.message });
  }
});

// PUT /api/notifications/mark-all-read  — mark ALL notifications for the user as read
app.put('/api/notifications/mark-all-read', authenticate, async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);
    await Notification.updateMany(
      { $or: [{ recipient: userId }, { recipientId: userId }], isRead: false },
      { isRead: true }
    );
    res.status(200).json({ message: 'All notifications marked as read' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to mark all as read', details: error.message });
  }
});

// ==================== Error Handling ====================

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// General Error Handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error', details: err.message });
});

// ==================== Start Server ====================

server.listen(PORT, () => {
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
  console.log('📻 WebSocket Radio Tower is online!');
  console.log('📝 Available endpoints:');
  console.log('  Users: POST /api/users, GET /api/users, GET /api/users/:id');
  console.log('  Chatrooms: POST /api/chatrooms, GET /api/chatrooms, GET /api/chatrooms/:id');
  console.log('  Assignments: POST /api/assignments, GET /api/assignments, GET /api/assignments/:id');
  console.log('  Quizzes: POST /api/quizzes, GET /api/quizzes, GET /api/quizzes/:id');
  console.log('  Submissions: POST /api/submissions, GET /api/submissions, PUT /api/submissions/:id');
  console.log('  Study Materials: POST /api/study-materials, GET /api/study-materials');
  console.log('  Announcements: POST /api/announcements, GET /api/announcements');
});

export { User, Chatroom, Message, Assignment, Quiz, Submission, StudyMaterial, Announcement, Notification };