const googleTTS = require('google-tts-api');
const https = require('https');
const http = require('http');

const speakText = async (req, res) => {
  try {
    const { text, lang, speed } = req.query;

    if (!text || text.trim() === '') {
      return res.status(400).json({ error: 'No text provided' });
    }

    const cleanText = text.trim();
    const language = lang || 'en';
    const slow = speed === 'slow';

    // If text is short (under 200 chars), single request
    if (cleanText.length <= 200) {
      const url = googleTTS.getAudioUrl(cleanText, {
        lang: language,
        slow: slow,
        host: 'https://translate.google.com',
      });

      // Fetch audio from Google and pipe to response
      const audioData = await fetchAudioBuffer(url);
      res.set({
        'Content-Type': 'audio/mpeg',
        'Content-Length': audioData.length,
        'Cache-Control': 'public, max-age=3600',
      });
      return res.send(audioData);
    }

    // If text is long, split into chunks
    const allParts = googleTTS.getAllAudioUrls(cleanText, {
      lang: language,
      slow: slow,
      host: 'https://translate.google.com',
    });

    // Fetch all audio parts and combine
    const audioBuffers = [];
    for (const part of allParts) {
      const buffer = await fetchAudioBuffer(part.url);
      audioBuffers.push(buffer);
    }

    const combined = Buffer.concat(audioBuffers);

    res.set({
      'Content-Type': 'audio/mpeg',
      'Content-Length': combined.length,
      'Cache-Control': 'public, max-age=3600',
    });
    res.send(combined);

  } catch (error) {
    console.error('TTS Error:', error);
    res.status(500).json({ error: 'Failed to generate speech audio' });
  }
};

// Helper: fetch audio from URL and return Buffer
function fetchAudioBuffer(url) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;

    client.get(url, (response) => {
      // Handle redirects
      if (response.statusCode === 301 || response.statusCode === 302) {
        fetchAudioBuffer(response.headers.location)
          .then(resolve)
          .catch(reject);
        return;
      }

      if (response.statusCode !== 200) {
        reject(new Error(`HTTP ${response.statusCode}`));
        return;
      }

      const chunks = [];
      response.on('data', (chunk) => chunks.push(chunk));
      response.on('end', () => resolve(Buffer.concat(chunks)));
      response.on('error', reject);
    }).on('error', reject);
  });
}

module.exports = { speakText };