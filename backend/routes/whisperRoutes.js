const express  = require('express');
const multer   = require('multer');
const { exec } = require('child_process');
const fs       = require('fs');
const path     = require('path');
const os       = require('os');
const router   = express.Router();
const { verifyToken } = require('../middleware/auth');

const upload = multer({
  storage: multer.memoryStorage(),
  limits:  { fileSize: 25 * 1024 * 1024 },
});

const PYTHON      = '/home/sine/Accessible-exam-system2/whisper-venv/bin/python3';
const BASE_MODEL  = '/home/sine/.cache/whisper/base.pt';

router.post('/transcribe', verifyToken, upload.single('audio'), (req, res) => {
  console.log('🎤 Transcribe request received');

  if (!req.file) {
    return res.status(400).json({ error: 'No audio file' });
  }

  console.log(`📁 ${req.file.size} bytes, ${req.file.mimetype}`);

  // Save audio
  const ext      = req.file.mimetype.includes('ogg') ? 'ogg' : 'webm';
  const tmpAudio = path.join(os.tmpdir(), `rec_${Date.now()}.${ext}`);
  const tmpWav   = path.join(os.tmpdir(), `rec_${Date.now()}.wav`);

  try {
    fs.writeFileSync(tmpAudio, req.file.buffer);
  } catch(e) {
    return res.status(500).json({ error: 'Failed to save audio' });
  }

  // Convert to WAV with ffmpeg
  exec(
    `ffmpeg -y -i "${tmpAudio}" -ar 16000 -ac 1 -c:a pcm_s16le "${tmpWav}" 2>/dev/null`,
    { timeout: 30000 },
    (ffErr) => {
      const audioFile =
        (!ffErr && fs.existsSync(tmpWav) && fs.statSync(tmpWav).size > 100)
          ? tmpWav
          : tmpAudio;

      const audioSize = fs.existsSync(audioFile) ? fs.statSync(audioFile).size : 0;
      console.log(`🎵 Audio: ${audioFile} (${audioSize} bytes)`);

      // Check base model
      const modelSize = fs.existsSync(BASE_MODEL) ? fs.statSync(BASE_MODEL).size : 0;
      const modelOk   = modelSize > 100000000; // > 100MB = valid
      console.log(`🤖 Base model: ${modelSize} bytes, valid: ${modelOk}`);

      // Write python script
      const scriptFile = path.join(os.tmpdir(), `wscript_${Date.now()}.py`);
      const pyScript   = `
import sys, warnings, os
warnings.filterwarnings('ignore')

audio_file = r"${audioFile}"
model_ok   = ${modelOk ? 'True' : 'False'}

if model_ok:
    try:
        import whisper
        print("Loading base model...", file=sys.stderr)
        model  = whisper.load_model("base")
        print("Transcribing...", file=sys.stderr)
        result = model.transcribe(
            audio_file,
            language='en',
            fp16=False,
            verbose=False
        )
        text = result['text'].strip()
        print(f"Whisper result: {text}", file=sys.stderr)
        if text:
            print("RESULT:" + text)
            sys.exit(0)
        else:
            print("Empty result from whisper", file=sys.stderr)
    except Exception as e:
        print(f"Whisper error: {e}", file=sys.stderr)
else:
    print("Base model not available", file=sys.stderr)

print("FALLBACK:no_method")
sys.exit(1)
`;

      fs.writeFileSync(scriptFile, pyScript);
      console.log('Running transcription...');

      exec(`${PYTHON} "${scriptFile}"`,
        { timeout: 180000, maxBuffer: 10 * 1024 * 1024 },
        (err, stdout, stderr) => {
          // Cleanup files
          [tmpAudio, tmpWav, scriptFile].forEach(f => {
            try { if (fs.existsSync(f)) fs.unlinkSync(f); } catch(e){}
          });

          if (stderr) console.log('🐍 Python:', stderr.trim().substring(0, 300));
          if (stdout) console.log('📤 Output:', stdout.trim().substring(0, 200));

          // Parse RESULT
          const lines = (stdout || '').split('\n');
          for (const line of lines) {
            if (line.startsWith('RESULT:')) {
              const text = line.replace('RESULT:', '').trim();
              if (text) {
                console.log(`✅ Transcribed: "${text}"`);
                return res.json({ text, source: 'whisper-base' });
              }
            }
          }

          // Fallback
          console.log('⚠️ Returning browser fallback');
          return res.json({
            text:    '',
            source:  'fallback',
            message: 'NO_OPENAI_KEY',
          });
        }
      );
    }
  );
});

module.exports = router;
