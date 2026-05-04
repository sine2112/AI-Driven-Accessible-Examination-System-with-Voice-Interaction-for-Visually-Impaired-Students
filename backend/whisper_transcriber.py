import sys
import json
import whisper
import os

def transcribe_audio(audio_file_path):
    """
    Transcribe audio file using OpenAI Whisper
    Returns: JSON with transcribed text
    """
    try:
        # Load the model (base model is good for most cases)
        # Options: tiny, base, small, medium, large
        # For faster results, use 'base' or 'tiny'
        model = whisper.load_model("base")
        
        # Transcribe
        result = model.transcribe(audio_file_path, language="en")
        
        # Return the text
        transcribed_text = result["text"].strip()
        
        print(json.dumps({
            "success": True,
            "text": transcribed_text
        }))
        
    except Exception as e:
        print(json.dumps({
            "success": False,
            "error": str(e)
        }))
        sys.exit(1)

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({
            "success": False,
            "error": "No audio file path provided"
        }))
        sys.exit(1)
    
    audio_path = sys.argv[1]
    
    if not os.path.exists(audio_path):
        print(json.dumps({
            "success": False,
            "error": f"Audio file not found: {audio_path}"
        }))
        sys.exit(1)
    
    transcribe_audio(audio_path)