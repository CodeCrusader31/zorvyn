const { body } = require('express-validator');

const roleRules = [
  body('role')
    .notEmpty()
    .withMessage('Role is required')
    .isIn(['viewer', 'analyst', 'admin'])
    .withMessage('Role must be one of: viewer, analyst, admin'),
];

const statusRules = [
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(['active', 'inactive'])
    .withMessage('Status must be either active or inactive'),
];

module.exports = { roleRules, statusRules };
