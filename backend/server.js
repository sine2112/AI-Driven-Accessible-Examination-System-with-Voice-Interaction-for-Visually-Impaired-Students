const express = require('express');
const cors = require('cors');
require('dotenv').config();

// ================= ROUTE IMPORTS =================
console.log('========================================');
console.log('📚 LOADING ROUTES...');
console.log('========================================');

const authRoutes = require('./routes/authRoutes');
const examRoutes = require('./routes/examRoutes');
const questionRoutes = require('./routes/questionRoutes');
const answerRoutes = require('./routes/answerRoutes');
const studentRoutes = require('./routes/studentRoutes');

// ✅ NEW: Permission routes
const permissionRoutes = require('./routes/permissionRoutes');

// Optional routes (only if files exist)
let ocrRoutes, ttsRoutes, speechRoutes, whisperRoutes, examAssignmentRoutes, resultRoutes;

try { ocrRoutes = require('./routes/ocrRoutes'); } catch(e) { console.log('⚠️  OCR routes not found (optional)'); }
try { ttsRoutes = require('./routes/ttsRoutes'); } catch(e) { console.log('⚠️  TTS routes not found (optional)'); }
try { speechRoutes = require('./routes/speechRoutes'); } catch(e) { console.log('⚠️  Speech routes not found (optional)'); }
try { whisperRoutes = require('./routes/whisperRoutes'); } catch(e) { console.log('⚠️  Whisper routes not found (optional)'); }
try { examAssignmentRoutes = require('./routes/examAssignmentRoutes'); } catch(e) { console.log('⚠️  Exam assignment routes not found (optional)'); }
try { resultRoutes = require('./routes/resultRoutes'); } catch(e) { console.log('⚠️  Result routes not found (optional)'); }

console.log('✅ All available routes loaded');
console.log('========================================\n');

// ================= INIT APP =================
const app = express();

// ================= MIDDLEWARE =================
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ✅ REQUEST LOGGING
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path}`);
  next();
});

// ================= ROUTES =================
console.log('🔗 REGISTERING ROUTES...\n');

// Core routes
app.use('/api/auth', authRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/answers', answerRoutes);

// Student routes
app.use('/api', studentRoutes);

// ✅ NEW: Permission route registration
app.use('/api/permissions', permissionRoutes);

// Optional routes
if (ocrRoutes) app.use('/api/ocr', ocrRoutes);
if (ttsRoutes) app.use('/api/tts', ttsRoutes);
if (speechRoutes) app.use('/api/speech-to-text', speechRoutes);
if (whisperRoutes) app.use('/api/whisper', whisperRoutes);
if (examAssignmentRoutes) app.use('/api/exam-assignments', examAssignmentRoutes);
if (resultRoutes) app.use('/api/results', resultRoutes);

console.log('✅ All routes registered\n');

// ================= HEALTH CHECK =================
app.get('/', (req, res) => {
  res.json({
    message: 'AI-Based Accessible Exam System API',
    timestamp: new Date(),
    status: 'OK',
    version: '1.0.0'
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    routes: {
      core: [
        'POST /api/auth/register',
        'POST /api/auth/login',
        'GET  /api/exams',
        'GET  /api/exams/:examId',
        'POST /api/exams',
        'GET  /api/exams/:examId/questions',
        'POST /api/exams/:examId/questions',
        'POST /api/answers/:examId/submit-all',
        'GET  /api/student/exam/:examId',
        'POST /api/student/submit-exam/:examId',
        'GET  /api/permissions' // ✅ added visibility
      ],
      optional: [
        ocrRoutes ? '/api/ocr' : null,
        ttsRoutes ? '/api/tts' : null,
        speechRoutes ? '/api/speech-to-text' : null,
        whisperRoutes ? '/api/whisper' : null,
        examAssignmentRoutes ? '/api/exam-assignments' : null,
        resultRoutes ? '/api/results' : null
      ].filter(Boolean)
    }
  });
});

// ✅ TEST ENDPOINT
app.get('/api/test', (req, res) => {
  res.json({
    message: '✅ API is working perfectly!',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    testEndpoints: {
      health: 'GET /api/health',
      studentExam: 'GET /api/student/exam/:examId',
      submitExam: 'POST /api/student/submit-exam/:examId',
      questions: 'GET /api/exams/:examId/questions',
      submitAnswers: 'POST /api/answers/:examId/submit-all',
      permissions: 'GET /api/permissions' // ✅ added here too
    }
  });
});

// ================= 404 HANDLER =================
app.use((req, res, next) => {
  console.log('========================================');
  console.log('❌ 404 - ROUTE NOT FOUND');
  console.log('========================================');
  console.log('Method:', req.method);
  console.log('Path:', req.path);
  console.log('Headers:', req.headers);
  console.log('========================================\n');
  
  res.status(404).json({
    error: 'Route not found',
    method: req.method,
    path: req.path,
    suggestion: 'Check /api/health for available routes'
  });
});

// ================= ERROR HANDLER =================
app.use((err, req, res, next) => {
  console.error('========================================');
  console.error('❌ SERVER ERROR');
  console.error('========================================');
  console.error('Error:', err.message);
  console.error('Stack:', err.stack);
  console.error('Path:', req.path);
  console.log('========================================\n');
  
  res.status(500).json({
    error: 'Internal server error',
    message: err.message,
    path: req.path,
    timestamp: new Date().toISOString()
  });
});

// ================= START SERVER =================
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log('\n========================================');
  console.log('🚀 SERVER STARTED SUCCESSFULLY');
  console.log('========================================');
  console.log(`📡 Port: ${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🕐 Started at: ${new Date().toISOString()}`);
  console.log('\n📋 AVAILABLE ENDPOINTS:');
  console.log('========================================');
  console.log(`GET  http://localhost:${PORT}/api/permissions`); // ✅ added here
  console.log('========================================\n');
});

module.exports = app;