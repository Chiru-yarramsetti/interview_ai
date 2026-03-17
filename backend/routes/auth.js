/**
 * Auth Routes - Login & Register
 */
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// POST /api/auth/register
router.post('/register', authController.register);

// POST /api/auth/login
router.post('/login', authController.login);

// GET /api/auth/me (protected)
router.get('/me', require('../middleware/auth'), authController.getMe);

module.exports = router;
