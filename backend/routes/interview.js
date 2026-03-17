/**
 * Interview Routes
 */
const express = require('express');
const router = express.Router();
const interviewController = require('../controllers/interviewController');

// Start Interview (Generates 20 questions)
router.post('/start', interviewController.startInterview);
router.post('/questions', interviewController.startInterview); // Alias for compatibility

// Submit Interview (Evaluates and saves to DB)
router.post('/submit', interviewController.submitInterview);
router.post('/evaluate', interviewController.submitInterview); // Alias for compatibility

module.exports = router;
