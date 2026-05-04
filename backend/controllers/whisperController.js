const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');
const util = require('util');

const execPromise = util.promisify(exec);

const transcribeAudio = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No audio file provided' });
    }

    const tempDir = path.join(__dirname, '../../temp');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    const tempFilePath = path.join(tempDir, `audio_${Date.now()}.webm`);
    fs.writeFileSync(tempFilePath, req.file.buffer);

    console.log(`📝 Audio saved to: ${tempFilePath}`);

    const pythonScriptPath = path.join(__dirname, '../whisper_transcriber.py');
    
    // 🎯 EXACT PATH FIX FOR YOUR LINUX MACHINE
    // We use the exact path from your terminal logs to find Python
    const pythonPath = '/home/sine/Accessible-exam-system2/whisper-venv/bin/python';

    console.log(`🚀 Executing Whisper AI using Python at: ${pythonPath}`);
    console.log(`📜 Using script at: ${pythonScriptPath}`);
    
    // Execute Python Whisper script
    const { stdout, stderr } = await execPromise(
      `"${pythonPath}" "${pythonScriptPath}" "${tempFilePath}"`,
      { timeout: 120000 } // 2 minutes timeout
    );

    // Parse JSON response from Python script
    let result;
    try {
      result = JSON.parse(stdout);
    } catch (parseErr) {
      console.error('❌ Failed to parse Python output:', stdout);
      console.error('Python Error Log:', stderr);
      throw new Error('Whisper AI failed to process the audio.');
    }

    // Clean up temp file
    if (fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
    }

    if (!result.success) {
      return res.status(500).json({ 
        error: 'Transcription failed: ' + result.error 
      });
    }

    console.log(`✅ Transcription successful: ${result.text}`);

    res.json({
      success: true,
      text: result.text,
      message: 'Audio transcribed successfully'
    });

  } catch (error) {
    console.error('❌ Backend Transcription error:', error.message || error);
    
    // Clean up temp file if it exists
    if (req.file) {
      const tempDir = path.join(__dirname, '../../temp');
      const tempFilePath = path.join(tempDir, `audio_${Date.now()}.webm`);
      if (fs.existsSync(tempFilePath)) {
        fs.unlinkSync(tempFilePath);
      }
    }

    res.status(500).json({ 
      error: error.message || 'Transcription failed'
    });
  }
};

module.exports = { transcribeAudio };
