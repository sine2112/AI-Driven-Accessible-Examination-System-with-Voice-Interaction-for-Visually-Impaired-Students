const googleTTS = require('google-tts-api');
const https = require('https');
const http = require('http');

// ── Audio cache to avoid re-fetching same text ────────────────────────────
const audioCache = new Map();

const speakText = async (req, res) => {
  try {
    const { text, lang, speed } = req.query;

    if (!text || text.trim() === '') {
      return res.status(400).json({ error: 'No text provided' });
    }

    const cleanText = text.trim();
    const language  = 'en-US'; // Always use en-US for best quality
    const slow      = false;   // Never slow - fast response

    // ── Check cache first - instant response ──────────────────────────
    const cacheKey = `${cleanText}_${language}`;
    if (audioCache.has(cacheKey)) {
      console.log('⚡ Cache hit - instant response!');
      const cached = audioCache.get(cacheKey);
      res.set({
        'Content-Type':   'audio/mpeg',
        'Content-Length':  cached.length,
        'Cache-Control':  'public, max-age=86400',
      });
      return res.send(cached);
    }

    let combined;

    if (cleanText.length <= 200) {
      // ── Short text: single fast request ───────────────────────────
      const url = googleTTS.getAudioUrl(cleanText, {
        lang:  language,
        slow:  slow,
        host:  'https://translate.google.com',
      });
      combined = await fetchAudioBuffer(url);

    } else {
      // ── Long text: fetch all chunks in PARALLEL (much faster) ──────
      const allParts = googleTTS.getAllAudioUrls(cleanText, {
        lang:  language,
        slow:  slow,
        host:  'https://translate.google.com',
      });

      const buffers = await Promise.all(
        allParts.map(part => fetchAudioBuffer(part.url))
      );
      combined = Buffer.concat(buffers);
    }

    // ── Save to cache ─────────────────────────────────────────────────
    if (audioCache.size >= 100) {
      const firstKey = audioCache.keys().next().value;
      audioCache.delete(firstKey);
    }
    audioCache.set(cacheKey, combined);
    console.log(`✅ TTS generated and cached: "${cleanText.substring(0, 40)}..."`);

    res.set({
      'Content-Type':   'audio/mpeg',
      'Content-Length':  combined.length,
      'Cache-Control':  'public, max-age=86400',
    });
    res.send(combined);

  } catch (error) {
    console.error('❌ TTS Error:', error);

    // ── Fallback: try basic en ────────────────────────────────────────
    try {
      const cleanText = req.query.text.trim();
      const url = googleTTS.getAudioUrl(cleanText, {
        lang: 'en',
        slow: false,
        host: 'https://translate.google.com',
      });
      const audioData = await fetchAudioBuffer(url);
      res.set({
        'Content-Type':   'audio/mpeg',
        'Content-Length':  audioData.length,
        'Cache-Control':  'public, max-age=3600',
      });
      return res.send(audioData);
    } catch (fallbackErr) {
      console.error('❌ Fallback TTS Error:', fallbackErr);
      res.status(500).json({ error: 'Failed to generate speech audio' });
    }
  }
};

// ── Fetch audio buffer with timeout ──────────────────────────────────────
function fetchAudioBuffer(url, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const client  = url.startsWith('https') ? https : http;
    const timeout = setTimeout(() => {
      reject(new Error('TTS request timed out'));
    }, timeoutMs);

    const request = client.get(url, (response) => {
      // Handle redirects
      if (response.statusCode === 301 || response.statusCode === 302) {
        clearTimeout(timeout);
        fetchAudioBuffer(response.headers.location, timeoutMs)
          .then(resolve).catch(reject);
        return;
      }

      if (response.statusCode !== 200) {
        clearTimeout(timeout);
        reject(new Error(`HTTP ${response.statusCode}`));
        return;
      }

      const chunks = [];
      response.on('data',  chunk => chunks.push(chunk));
      response.on('end',   ()    => { clearTimeout(timeout); resolve(Buffer.concat(chunks)); });
      response.on('error', err   => { clearTimeout(timeout); reject(err); });
    });

    request.on('error', err => { clearTimeout(timeout); reject(err); });
  });
}

// ── Pre-warm cache with common phrases on startup ─────────────────────────
const prewarmCache = async () => {
  const phrases = ['True', 'False', 'Correct', 'Question'];
  for (const phrase of phrases) {
    try {
      const url = googleTTS.getAudioUrl(phrase, {
        lang: 'en-US', slow: false,
        host: 'https://translate.google.com',
      });
      const buf = await fetchAudioBuffer(url);
      audioCache.set(`${phrase}_en-US`, buf);
      console.log(`🔥 Pre-warmed: "${phrase}"`);
    } catch (e) { /* ignore */ }
  }
};

// Pre-warm after 3 seconds
setTimeout(prewarmCache, 3000);

module.exports = { speakText };