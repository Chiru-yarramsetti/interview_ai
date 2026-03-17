/**
 * Skill Analysis Routes
 */
const express = require('express');
const router = express.Router();
const skillController = require('../controllers/skillController');

// POST /api/skill-analysis - Analyze skill gap
router.post('/', skillController.analyzeSkills);

module.exports = router;
