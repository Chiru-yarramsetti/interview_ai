/**
 * Resume Routes
 */
const express = require('express');
const router = express.Router();
const resumeController = require('../controllers/resumeController');
const auth = require('../middleware/auth');

// POST /api/resume/generate - Generate AI resume
router.post('/generate', resumeController.generateResume);

// POST /api/resume/verify-skill/question - Generate a skill question
router.post('/verify-skill/question', resumeController.generateSkillQuestion);

// POST /api/resume/verify-skill/answer - Verify the answer
router.post('/verify-skill/answer', resumeController.verifySkillAnswer);

// POST /api/resume/save - Save resume data (protected)
router.post('/save', auth, resumeController.saveResume);

module.exports = router;
