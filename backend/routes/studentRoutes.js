const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');
const { verifyToken, verifyAdmin } = require('../middleware/authMiddleware');

router.get('/', verifyToken, verifyAdmin, studentController.getAllStudents);
router.get('/org/:orgId', verifyToken, verifyAdmin, studentController.getStudentsByOrg);
router.post('/assign', verifyToken, verifyAdmin, studentController.assignStudentToOrg);

module.exports = router;
