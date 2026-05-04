const Tesseract = require('tesseract.js');

const processImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    const { data: { text } } = await Tesseract.recognize(
      req.file.buffer,
      'eng',
      {
        logger: m => console.log(m),
      }
    );

    res.status(200).json({
      message: 'Image processed successfully',
      extractedText: text.trim(),
    });
  } catch (error) {
    console.error('OCR Error:', error);
    res.status(500).json({ error: 'Failed to process image' });
  }
};

module.exports = { processImage };