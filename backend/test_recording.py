# Simple test script for voice recording and transcription
from whisper_service import WhisperService

print("\n=== Simple Voice Recording Test ===\n")

# Initialize service
print("Initializing Whisper...")
service = WhisperService()

# Choose language
print("\nAvailable languages:")
print("  en - English")
print("  ta - Tamil")
print("  hi - Hindi")
print("  es - Spanish")
print("  fr - French")

language = input("\nEnter language code (default: en): ").strip() or "en"

print(f"\n✅ Recording will transcribe in: {language}")
print("\n" + "="*50)
print("Press ENTER when you're ready to start recording...")
input()

# Start recording
service.start_recording()

# Wait for user to press Enter to stop
input()

# Stop recording
import tempfile
temp_file = tempfile.mktemp(suffix=".wav")
audio_file = service.stop_recording(temp_file)

if audio_file:
    print(f"\n✅ Audio saved successfully!")
    
    # Transcribe
    print(f"\n🎯 Transcribing in {language}...")
    try:
        result = service.transcribe_audio(audio_file, language=language)
        
        print("\n" + "="*50)
        print("📝 TRANSCRIPTION RESULT")
        print("="*50)
        print(result["text"])
        print("="*50)
        print(f"\n✅ Language used: {result['language']}")
        
    except Exception as e:
        print(f"\n❌ Transcription error: {e}")
        import traceback
        traceback.print_exc()
    
    # Clean up
    import os
    try:
        os.remove(temp_file)
    except:
        pass
else:
    print("\n❌ Recording failed!")

print("\n✅ Done!")
