const express = require('express');
const router = express.Router();
const examController = require('../controllers/examController');
const { verifyToken, verifyAdmin } = require('../middleware/authMiddleware');

// Admin Routes for Exams
router.post('/', verifyToken, verifyAdmin, examController.createExam);
router.get('/org/:orgId', verifyToken, verifyAdmin, examController.getExamsByOrgAdmin);

// Admin Routes for Questions
router.post('/:examId/questions', verifyToken, verifyAdmin, examController.addQuestion);
router.get('/:examId/questions', verifyToken, verifyAdmin, examController.getExamQuestionsAdmin);

// Admin Routes for Results
router.get('/:examId/results', verifyToken, verifyAdmin, examController.getExamResultsAdmin);
router.put('/results/:resultId', verifyToken, verifyAdmin, examController.updateResultAdmin);
router.put('/:examId/results/publish', verifyToken, verifyAdmin, examController.publishExamResults);

module.exports = router;
