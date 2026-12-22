const express = require('express');
const { signup, login } = require('../controllers/authController');
const { validate, validateSignup, validateLogin } = require('../middleware/validate');

const router = express.Router();

router.post('/signup', validate(validateSignup), signup);
router.post('/login', validate(validateLogin), login);

module.exports = router;
