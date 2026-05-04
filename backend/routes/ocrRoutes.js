const express = require('express');
const router = express.Router();
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });
const { processImage } = require('../controllers/ocrController');
const { verifyToken } = require('../middleware/auth');

router.post('/process', verifyToken, upload.single('image'), processImage);

module.exports = router;