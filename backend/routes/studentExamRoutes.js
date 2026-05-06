const express = require('express');
const router = express.Router();
const studentExamController = require('../controllers/studentExamController');
const { verifyToken, verifyStudent } = require('../middleware/authMiddleware');

router.get('/available', verifyToken, studentExamController.getAvailableExams);
router.get('/history', verifyToken, studentExamController.getStudentHistory);
router.post('/start/:examId', verifyToken, studentExamController.startExam);
router.post('/submit/:attemptId', verifyToken, verifyStudent, studentExamController.submitExam);
router.get('/result/:attemptId', verifyToken, verifyStudent, studentExamController.getExamResult);

module.exports = router;
