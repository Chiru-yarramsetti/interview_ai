/**
 * Portfolio Routes
 */
const express = require('express');
const router = express.Router();
const portfolioController = require('../controllers/portfolioController');

// POST /api/portfolio/create - Generate portfolio HTML
router.post('/create', portfolioController.createPortfolio);

module.exports = router;
