const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const { roleRules, statusRules } = require('../validators/userValidator');
const { handleValidation } = require('../validators/authValidator');


router.use(authenticate, authorize('admin'));

router.get('/', userController.getAllUsers);
router.patch('/:id/role', roleRules, handleValidation, userController.updateRole);
router.patch('/:id/status', statusRules, handleValidation, userController.updateStatus);

module.exports = router;
