const express = require('express');
const app = express();
const port = process.env.PORT || 3001;

app.use(express.json());

// In-memory data stores (replace with real database later)
let teacherSchedule = [];
let teachersStatus = [
  { id: 1, name: 'Dr. Smith', subject: 'Mathematics', room: 'F-101', isFree: false, currentClass: '10A', currentSubject: 'Algebra', timeRemaining: '20 min' },
  { id: 2, name: 'Prof. Johnson', subject: 'Physics', room: 'F-102', isFree: true, freePeriod: 'Period 3 (11:00-12:00)' },
  { id: 3, name: 'Dr. Williams', subject: 'Chemistry', room: 'F-103', isFree: false, currentClass: '12B', currentSubject: 'Organic Chem', timeRemaining: '35 min' },
  { id: 4, name: 'Prof. Brown', subject: 'Biology', room: 'F-104', isFree: true, freePeriod: 'Period 2 (10:00-11:00)' },
  { id: 5, name: 'Dr. Davis', subject: 'Computer Science', room: 'F-105', isFree: false, currentClass: '11A', currentSubject: 'Data Structures', timeRemaining: '15 min' }
];

// Generate unique ID
const generateId = () => Date.now().toString(36) + Math.random().toString(36).substr(2);

// @route   GET /api/teacher/schedule
// @desc    Get teacher's current schedule
// @access  Public
app.get('/api/teacher/schedule', (req, res) => {
  res.json(teacherSchedule);
});

// @route   POST /api/teacher/schedule
// @desc    Update/add teacher schedule
// @access  Public
app.post('/api/teacher/schedule', (req, res) => {
  const { teacherId, classId, subject, day, startTime, duration } = req.body;

  if (!teacherId || !classId || !subject || !day || !startTime || !duration) {
    return res.status(400).json({ success: false, message: 'All fields are required' });
  }

  const newSlot = {
    id: generateId(),
    teacherId,
    classId,
    subject,
    day,
    startTime,
    duration: parseInt(duration),
    status: 'scheduled'
  };

  teacherSchedule.push(newSlot);
  res.json({ success: true, slot: newSlot });
});

// @route   GET /api/teachers/status
// @desc    Get all teachers' current status
// @access  Public
app.get('/api/teachers/status', (req, res) => {
  res.json(teachersStatus);
});

// Start server
app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});

module.exports = app;
