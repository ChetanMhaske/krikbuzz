const express = require('express');
const {
  listMatches,
  getBallsSince,
  controlSimulation,
} = require('../controllers/matchController');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const {
  validate,
  validateBallsSince,
  validateSimulateAction,
} = require('../middleware/validate');

const router = express.Router();

router.get('/', listMatches);
router.get('/:id/balls', validate(validateBallsSince), getBallsSince);
router.post(
  '/:id/simulate',
  auth,
  requireRole('admin'),
  validate(validateSimulateAction),
  controlSimulation
);

module.exports = router;
