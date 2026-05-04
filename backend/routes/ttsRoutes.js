const express  = require('express');
const { exec } = require('child_process');
const fs       = require('fs');
const path     = require('path');
const os       = require('os');
const router   = express.Router();

// ── Sanitize text for shell command ──────────────────────────────────────────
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

// ── espeak-ng → WAV ───────────────────────────────────────────────────────────
const speakEspeak = (text, res) => {
  const safe    = sanitize(text);
  const tmpWav  = path.join(os.tmpdir(), `tts_${Date.now()}.wav`);
  const cmd     = `espeak-ng -v en-us -s 140 -p 55 -a 200 -g 3 "${safe}" -w "${tmpWav}"`;

  console.log(`🔊 espeak-ng: "${safe.substring(0,60)}"`);

  exec(cmd, { timeout: 20000 }, (err, _so, stderr) => {
    if (err || !fs.existsSync(tmpWav) || fs.statSync(tmpWav).size === 0) {
      console.error('❌ espeak-ng failed:', err?.message, stderr);
      try { fs.unlinkSync(tmpWav); } catch(e) {}
      return res.status(503).json({ error: 'TTS_USE_BROWSER' });
    }

    const size = fs.statSync(tmpWav).size;
    console.log(`✅ espeak-ng OK: ${size} bytes → streaming`);

    res.set({
      'Content-Type':   'audio/wav',
      'Content-Length': size,
      'Cache-Control':  'no-cache',
    });

    const stream = fs.createReadStream(tmpWav);
    stream.pipe(res);
    stream.on('close', () => { try { fs.unlinkSync(tmpWav); } catch(e){} });
  });
};

// ── gTTS (whisper-venv) → MP3 ─────────────────────────────────────────────────
const PYTHON = '/home/sine/Accessible-exam-system2/whisper-venv/bin/python3';

const speakGTTS = (text, lang, res) => {
  const safe   = sanitize(text);
  const tmpMp3 = path.join(os.tmpdir(), `tts_${Date.now()}.mp3`);
  const cmd    = `${PYTHON} -c "from gtts import gTTS; gTTS(text=\\"${safe}\\", lang='${lang}').save('${tmpMp3}')"`;

  exec(cmd, { timeout: 20000 }, (err) => {
    if (!err && fs.existsSync(tmpMp3) && fs.statSync(tmpMp3).size > 1000) {
      const size = fs.statSync(tmpMp3).size;
      console.log(`✅ gTTS OK: ${size} bytes → streaming`);
      res.set({
        'Content-Type':   'audio/mpeg',
        'Content-Length': size,
        'Cache-Control':  'no-cache',
      });
      const stream = fs.createReadStream(tmpMp3);
      stream.pipe(res);
      stream.on('close', () => { try { fs.unlinkSync(tmpMp3); } catch(e){} });
    } else {
      console.warn('⚠️ gTTS failed → espeak-ng fallback');
      try { fs.unlinkSync(tmpMp3); } catch(e) {}
      speakEspeak(text, res);
    }
  });
};

// ── Check gTTS available ──────────────────────────────────────────────────────
let gttsAvailable = null; // cache result

const checkGTTS = (cb) => {
  if (gttsAvailable !== null) return cb(gttsAvailable);
  exec(`${PYTHON} -c "import gtts; print('ok')"`, (err, stdout) => {
    gttsAvailable = !err && stdout.includes('ok');
    console.log(`gTTS available: ${gttsAvailable}`);
    cb(gttsAvailable);
  });
};

// ── GET /api/tts/speak?text=Hello&lang=en ────────────────────────────────────
router.get('/speak', (req, res) => {
  const text = (req.query.text || '').trim();
  const lang = req.query.lang || 'en';

  if (!text) return res.status(400).json({ error: 'No text provided' });

  console.log(`🔊 TTS GET: "${text.substring(0, 80)}"`);

  checkGTTS((available) => {
    if (available) {
      speakGTTS(text, lang, res);
    } else {
      speakEspeak(text, res);
    }
  });
});

// ── POST /api/tts/speak ───────────────────────────────────────────────────────
router.post('/speak', (req, res) => {
  const text = (req.body.text || '').trim();
  const lang = req.body.lang || 'en';

  if (!text) return res.status(400).json({ error: 'No text provided' });

  console.log(`🔊 TTS POST: "${text.substring(0, 80)}"`);

  checkGTTS((available) => {
    if (available) {
      speakGTTS(text, lang, res);
    } else {
      speakEspeak(text, res);
    }
  });
});

module.exports = router;
