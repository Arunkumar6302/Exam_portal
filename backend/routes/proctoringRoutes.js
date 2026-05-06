const express = require('express');
const router = express.Router();
const proctoringController = require('../controllers/proctoringController');
const { verifyToken, verifyStudent, verifyAdmin } = require('../middleware/authMiddleware');

// Student Routes for proctoring logging
router.post('/snapshot', verifyToken, verifyStudent, proctoringController.saveSnapshot);
router.post('/warning', verifyToken, verifyStudent, proctoringController.saveWarning);

// Admin Routes for monitoring
router.get('/active', verifyToken, verifyAdmin, proctoringController.getActiveAttemptsForAdmin);
router.get('/attempt/:attemptId', verifyToken, verifyAdmin, proctoringController.getLiveAttemptDetails);

module.exports = router;
