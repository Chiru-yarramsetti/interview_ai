/**
 * InterviewMate AI - Vercel API Entry Point
 */
const path = require('path');
// Adjusting path to .env which is now inside the backend directory
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const connectDB = require('../config/db');

const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve static frontend files
app.use(express.static(path.join(__dirname, '../../frontend')));

// API Routes - Adjusting paths since we are now in 'api' folder
app.use('/api/auth', require('../routes/auth'));
app.use('/api/resume', require('../routes/resume'));
app.use('/api/portfolio', require('../routes/portfolio'));
app.use('/api/skill-analysis', require('../routes/skillAnalysis'));
app.use('/api/interview', require('../routes/interview'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'InterviewMate AI Backend is running on Vercel 🚀', timestamp: new Date().toISOString() });
});

// Default route for API
app.get('/api', (req, res) => {
  res.json({ message: 'Welcome to InterviewMate AI API' });
});

// Serve frontend pages for all non-API routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../../frontend/index.html'));
});

// START SERVER (Only for local development)
if (process.env.NODE_ENV !== 'production') {
  const DEFAULT_PORT = parseInt(process.env.PORT) || 5000;
  
  const startServer = (port) => {
    const server = app.listen(port, () => {
      console.log(`\n🚀 InterviewMate AI Server running on http://localhost:${port}`);
      console.log(`📡 API available at http://localhost:${port}/api`);
      console.log(`🌐 Frontend at http://localhost:${port}\n`);
    }).on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.log(`⚠️  Port ${port} is busy, trying ${port + 1}...`);
        startServer(port + 1);
      } else {
        console.error('❌ Server Error:', err);
      }
    });
  };

  startServer(DEFAULT_PORT);
}

module.exports = app;
