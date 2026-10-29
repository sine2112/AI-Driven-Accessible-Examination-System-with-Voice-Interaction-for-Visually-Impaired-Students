const express  = require('express');
const { exec } = require('child_process');
const fs       = require('fs');
const path     = require('path');
const os       = require('os');
const router   = express.Router();

// ── Python path for gTTS ──────────────────────────────────────────────────
const PYTHON = '/home/sine/Accessible-exam-system2/whisper-venv/bin/python3';

// ── Audio cache to avoid re-generating same text ──────────────────────────
const audioCache = new Map();

// ── Sanitize text for shell command ──────────────────────────────────────
const sanitize = (text) =>
  text
    .replace(/\\/g, ' ')
    .replace(/"/g, ' ')
    .replace(/'/g, ' ')
    .replace(/`/g, ' ')
    .replace(/\$/g, ' ')
    .replace(/\n/g, '. ')
    .replace(/\r/g, ' ')
    .trim()
    .substring(0, 500);

// ── gTTS ONLY - good quality female voice ────────────────────────────────
const speakGTTS = (text, res) => {
  const safe     = sanitize(text);
  const cacheKey = safe;

  // ── Return cached audio instantly ────────────────────────────────────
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

  const tmpMp3 = path.join(os.tmpdir(), `tts_${Date.now()}.mp3`);

  // ── gTTS with female en-US voice ──────────────────────────────────
  // tld='com' gives US female voice - best quality
  const cmd = `${PYTHON} -c "
from gtts import gTTS
import sys
tts = gTTS(text=\\"${safe}\\", lang='en', tld='com', slow=False)
tts.save('${tmpMp3}')
print('done')
"`;

  console.log(`🔊 gTTS generating: "${safe.substring(0, 60)}..."`);

  exec(cmd, { timeout: 30000 }, (err, stdout, stderr) => {
    if (err || !fs.existsSync(tmpMp3) || fs.statSync(tmpMp3).size < 100) {
      console.error('❌ gTTS failed:', err?.message);
      try { fs.unlinkSync(tmpMp3); } catch (e) {}
      // Tell frontend to use browser speech
      return res.status(503).json({ error: 'TTS_USE_BROWSER' });
    }

    // ── Read file and cache it ────────────────────────────────────────
    const audioBuffer = fs.readFileSync(tmpMp3);
    try { fs.unlinkSync(tmpMp3); } catch (e) {}

    // Save to cache - max 100 items
    if (audioCache.size >= 100) {
      const firstKey = audioCache.keys().next().value;
      audioCache.delete(firstKey);
    }
    audioCache.set(cacheKey, audioBuffer);

    console.log(`✅ gTTS OK: ${audioBuffer.length} bytes`);

    res.set({
      'Content-Type':   'audio/mpeg',
      'Content-Length':  audioBuffer.length,
      'Cache-Control':  'public, max-age=86400',
    });
    res.send(audioBuffer);
  });
};

// ── GET /api/tts/speak?text=Hello ────────────────────────────────────────
router.get('/speak', (req, res) => {
  const text = (req.query.text || '').trim();

  if (!text) {
    return res.status(400).json({ error: 'No text provided' });
  }

  console.log(`🔊 TTS request: "${text.substring(0, 80)}"`);
  speakGTTS(text, res);
});

// ── POST /api/tts/speak ───────────────────────────────────────────────────
router.post('/speak', (req, res) => {
  const text = (req.body.text || '').trim();

  if (!text) {
    return res.status(400).json({ error: 'No text provided' });
  }

  console.log(`🔊 TTS POST: "${text.substring(0, 80)}"`);
  speakGTTS(text, res);
});

module.exports = router;