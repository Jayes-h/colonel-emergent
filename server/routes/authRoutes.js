const express = require('express');
const router = express.Router();
const { register, login, getProfile } = require('../modules/auth/authController');
const { authenticateToken } = require('../middleware/auth');

router.post('/register', register);
router.post('/login', login);
router.get('/profile', authenticateToken, getProfile);

module.exports = router;