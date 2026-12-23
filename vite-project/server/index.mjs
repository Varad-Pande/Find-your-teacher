import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, 'data.json');

const app = express();
const port = process.env.PORT || 3001;

// Allow both Student (:5173) and Faculty (:5174) origins in dev or via env
const ALLOWED_ORIGINS = (
  process.env.ALLOWED_ORIGINS ||
  'http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173,http://127.0.0.1:5174'
)
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader(
    'Access-Control-Allow-Methods',
    'GET,POST,PATCH,DELETE,OPTIONS'
  );
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

app.use(express.json());

const DEFAULT_TEACHERS = [
  {
    id: 1,
    teacherCode: 'T001',
    name: 'Dr. Smith',
    subject: 'Mathematics',
    room: 'F-101',
    isFree: false,
    currentClass: '10A',
    currentSubject: 'Algebra',
    timeRemaining: '20 min',
    freePeriod: 'Period 4 (12:00-13:00)',
  },
  {
    id: 2,
    teacherCode: 'T002',
    name: 'Prof. Johnson',
    subject: 'Physics',
    room: 'F-102',
    isFree: true,
    currentClass: '',
    currentSubject: '',
    timeRemaining: '',
    freePeriod: 'Period 3 (11:00-12:00)',
  },
  {
    id: 3,
    teacherCode: 'T003',
    name: 'Dr. Williams',
    subject: 'Chemistry',
    room: 'F-103',
    isFree: false,
    currentClass: '12B',
    currentSubject: 'Organic Chem',
    timeRemaining: '35 min',
    freePeriod: 'Period 5 (14:00-15:00)',
  },
  {
    id: 4,
    teacherCode: 'T004',
    name: 'Prof. Brown',
    subject: 'Biology',
    room: 'F-104',
    isFree: true,
    currentClass: '',
    currentSubject: '',
    timeRemaining: '',
    freePeriod: 'Period 2 (10:00-11:00)',
  },
  {
    id: 5,
    teacherCode: 'T005',
    name: 'Dr. Davis',
    subject: 'Computer Science',
    room: 'F-105',
    isFree: false,
    currentClass: '11A',
    currentSubject: 'Data Structures',
    timeRemaining: '15 min',
    freePeriod: 'Period 4 (12:00-13:00)',
  },
];

function loadStore() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      return {
        teachersStatus: Array.isArray(parsed.teachersStatus)
          ? parsed.teachersStatus
          : structuredClone(DEFAULT_TEACHERS),
        teacherSchedule: Array.isArray(parsed.teacherSchedule)
          ? parsed.teacherSchedule
          : [],
        doubtRequests: Array.isArray(parsed.doubtRequests)
          ? parsed.doubtRequests
          : [],
      };
    }
  } catch (err) {
    console.warn('Could not load data.json, using defaults:', err.message);
  }
  return {
    teachersStatus: structuredClone(DEFAULT_TEACHERS),
    teacherSchedule: [],
    doubtRequests: [],
  };
}

const store = loadStore();

function saveStore() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to persist data.json:', err.message);
  }
}

// Live SSE subscribers connecting Student & Faculty websites in real time
const sseClients = new Set();

function broadcast(eventType, payload = {}) {
  const message = `data: ${JSON.stringify({
    type: eventType,
    timestamp: new Date().toISOString(),
    ...payload,
  })}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(message);
    } catch {
      sseClients.delete(client);
    }
  }
}

const generateId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const findTeacher = (key) => {
  const normalized = String(key || '').trim().toUpperCase();
  return store.teachersStatus.find(
    (t) =>
      String(t.id) === normalized ||
      t.teacherCode.toUpperCase() === normalized
  );
};

const enrichTeacher = (teacher) => {
  const scheduledLectures = store.teacherSchedule.filter(
    (slot) =>
      slot.teacherId.toString().toUpperCase() ===
        teacher.teacherCode.toUpperCase() ||
      slot.teacherId.toString() === String(teacher.id)
  );
  return {
    ...teacher,
    scheduledLectures,
  };
};

// @route   GET /api/health
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    teachers: store.teachersStatus.length,
    schedules: store.teacherSchedule.length,
    doubts: store.doubtRequests.length,
    liveClients: sseClients.size,
  });
});

// @route   GET /api/events  (Server-Sent Events for real-time sync across both websites)
app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);
  sseClients.add(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(': keepalive\n\n');
    } catch {
      clearInterval(heartbeat);
      sseClients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
  });
});

// @route   GET /api/teachers/status
app.get('/api/teachers/status', (_req, res) => {
  res.json(store.teachersStatus.map(enrichTeacher));
});

// @route   PATCH /api/teachers/:id/status  (Faculty website)
app.patch('/api/teachers/:id/status', (req, res) => {
  const teacher = findTeacher(req.params.id);
  if (!teacher) {
    return res
      .status(404)
      .json({ success: false, message: 'Teacher not found' });
  }

  const {
    isFree,
    currentClass,
    currentSubject,
    timeRemaining,
    freePeriod,
    room,
  } = req.body;

  if (typeof isFree === 'boolean') teacher.isFree = isFree;
  if (typeof currentClass === 'string')
    teacher.currentClass = currentClass.trim();
  if (typeof currentSubject === 'string')
    teacher.currentSubject = currentSubject.trim();
  if (typeof timeRemaining === 'string')
    teacher.timeRemaining = timeRemaining.trim();
  if (typeof freePeriod === 'string') teacher.freePeriod = freePeriod.trim();
  if (typeof room === 'string' && room.trim()) teacher.room = room.trim();

  saveStore();
  const enriched = enrichTeacher(teacher);
  broadcast('teacher_status_updated', { teacherCode: teacher.teacherCode });
  res.json({ success: true, teacher: enriched });
});

// @route   GET /api/teacher/schedule
app.get('/api/teacher/schedule', (_req, res) => {
  res.json(store.teacherSchedule);
});

// @route   POST /api/teacher/schedule  (Faculty website)
app.post('/api/teacher/schedule', (req, res) => {
  const { teacherId, classId, subject, day, startTime, duration, room } =
    req.body;

  if (!teacherId || !classId || !subject || !day || !startTime || !duration) {
    return res
      .status(400)
      .json({ success: false, message: 'All fields are required' });
  }

  const matchedTeacher = findTeacher(teacherId);
  const newSlot = {
    id: generateId(),
    teacherId: matchedTeacher
      ? matchedTeacher.teacherCode
      : teacherId.toString().trim().toUpperCase(),
    teacherName: matchedTeacher
      ? matchedTeacher.name
      : teacherId.toString().trim(),
    classId: classId.toString().trim(),
    subject: subject.toString().trim(),
    room: room ? room.toString().trim() : matchedTeacher?.room || 'TBA',
    day: day.toString().trim(),
    startTime: startTime.toString().trim(),
    duration: parseInt(duration, 10) || 1,
    status: 'scheduled',
    updatedAt: new Date().toISOString(),
  };

  store.teacherSchedule.push(newSlot);
  saveStore();
  broadcast('schedule_created', { slot: newSlot });
  res.json({ success: true, slot: newSlot });
});

// @route   DELETE /api/teacher/schedule/:id  (Faculty website)
app.delete('/api/teacher/schedule/:id', (req, res) => {
  const idx = store.teacherSchedule.findIndex((s) => s.id === req.params.id);
  if (idx === -1) {
    return res
      .status(404)
      .json({ success: false, message: 'Schedule entry not found' });
  }
  const [removed] = store.teacherSchedule.splice(idx, 1);
  saveStore();
  broadcast('schedule_deleted', { id: removed.id });
  res.json({ success: true, removed });
});

// @route   GET /api/doubts  (Shared by Student & Faculty websites)
app.get('/api/doubts', (req, res) => {
  const teacherCode = req.query.teacherCode
    ? String(req.query.teacherCode).trim().toUpperCase()
    : '';
  const regNo = req.query.regNo
    ? String(req.query.regNo).trim().toUpperCase()
    : '';

  const list = store.doubtRequests.filter((d) => {
    const matchTeacher =
      !teacherCode || (d.teacherCode || '').toUpperCase() === teacherCode;
    const matchStudent = !regNo || (d.regNo || '').toUpperCase() === regNo;
    return matchTeacher && matchStudent;
  });

  res.json(list);
});

// @route   POST /api/doubts  (Student website creates doubt request)
app.post('/api/doubts', (req, res) => {
  const { teacherId, studentName, regNo, preferredTime, topic } = req.body;
  if (!teacherId || !studentName || !preferredTime || !topic) {
    return res.status(400).json({
      success: false,
      message: 'Teacher, student name, preferred time, and topic are required',
    });
  }

  const matchedTeacher = findTeacher(teacherId);
  const newDoubt = {
    id: generateId(),
    teacherId: matchedTeacher ? matchedTeacher.id : teacherId,
    teacherCode: matchedTeacher
      ? matchedTeacher.teacherCode
      : String(teacherId).toUpperCase(),
    teacherName: matchedTeacher ? matchedTeacher.name : String(teacherId),
    room: matchedTeacher?.room || 'TBA',
    studentName: studentName.toString().trim(),
    regNo: regNo ? regNo.toString().trim() : '',
    preferredTime: preferredTime.toString().trim(),
    topic: topic.toString().trim(),
    status: 'pending', // 'pending' | 'accepted' | 'completed' | 'declined'
    facultyNote: '',
    createdAt: new Date().toISOString(),
  };

  store.doubtRequests.unshift(newDoubt);
  saveStore();
  broadcast('doubt_created', { doubt: newDoubt });
  res.json({ success: true, doubt: newDoubt });
});

// @route   PATCH /api/doubts/:id  (Faculty website responds to doubt request)
app.patch('/api/doubts/:id', (req, res) => {
  const doubt = store.doubtRequests.find((d) => d.id === req.params.id);
  if (!doubt) {
    return res
      .status(404)
      .json({ success: false, message: 'Doubt request not found' });
  }

  const allowed = ['pending', 'accepted', 'completed', 'declined'];
  const { status, facultyNote } = req.body;

  if (status && !allowed.includes(status)) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid status value' });
  }

  if (status) doubt.status = status;
  if (typeof facultyNote === 'string') doubt.facultyNote = facultyNote.trim();
  doubt.updatedAt = new Date().toISOString();

  saveStore();
  broadcast('doubt_updated', { doubt });
  res.json({ success: true, doubt });
});

// @route   DELETE /api/doubts/:id
app.delete('/api/doubts/:id', (req, res) => {
  const idx = store.doubtRequests.findIndex((d) => d.id === req.params.id);
  if (idx === -1) {
    return res
      .status(404)
      .json({ success: false, message: 'Doubt request not found' });
  }
  const [removed] = store.doubtRequests.splice(idx, 1);
  saveStore();
  broadcast('doubt_deleted', { id: removed.id });
  res.json({ success: true, removed });
});

app.listen(port, () => {
  console.log(`VIERP Shared API running on http://localhost:${port}`);
});

export default app;
