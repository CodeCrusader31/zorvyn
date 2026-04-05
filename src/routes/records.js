const express = require('express');
const router = express.Router();
const recordController = require('../controllers/recordController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const { recordRules, updateRecordRules } = require('../validators/recordValidator');
const { handleValidation } = require('../validators/authValidator');


router.use(authenticate);


router.get('/', recordController.getRecords);
router.get('/:id', recordController.getRecordById);


router.post('/', authorize('admin'), recordRules, handleValidation, recordController.createRecord);
router.patch('/:id', authorize('admin'), updateRecordRules, handleValidation, recordController.updateRecord);
router.delete('/:id', authorize('admin'), recordController.deleteRecord);

module.exports = router;
