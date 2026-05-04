const express = require('express');
const multer = require('multer');
const router = express.Router();

const upload = multer({ storage: multer.memoryStorage() });

router.post('/', upload.single('audio'), async (req, res) => {
  try {
    // Here you integrate speech recognition service
    // For now we simulate
    res.json({ text: "Voice converted text example" });
  } catch (err) {
    res.status(500).json({ error: 'Speech recognition failed' });
  }
});

module.exports = router;