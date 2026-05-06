const express = require('express');
const router = express.Router();
const orgController = require('../controllers/orgController');
const { verifyToken, verifyAdmin, verifyStudent } = require('../middleware/authMiddleware');

// Admin Routes
router.post('/', verifyToken, verifyAdmin, orgController.createOrg);
router.get('/admin', verifyToken, verifyAdmin, orgController.getAdminOrgs);
router.put('/:id', verifyToken, verifyAdmin, orgController.updateOrg);
router.delete('/:id', verifyToken, verifyAdmin, orgController.deleteOrg);

// Student join route
router.post('/join', verifyToken, verifyStudent, orgController.joinOrg);

// Public/All route
router.get('/', orgController.getAllOrgs);

module.exports = router;
