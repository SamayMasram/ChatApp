const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { getChats, addContact } = require('../controllers/userController');

const router = express.Router();

router.get('/chats', protect, getChats);
router.post('/contacts', protect, addContact);

module.exports = router;
