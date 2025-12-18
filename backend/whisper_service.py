# backend/whisper_service.py
import importlib
import sys
import os
import tempfile
import wave
import threading

try:
    whisper = importlib.import_module("whisper")
except Exception:
    raise ImportError(
        "The 'whisper' package is not installed or could not be resolved. "
        "Install it with: pip install -U openai-whisper"
    )

try:
    import pyaudio
except ImportError:
    raise ImportError(
        "The 'pyaudio' package is not installed. "
        "Install it with: pip install pyaudio"
    )

try:
    import numpy as np
except ImportError:
    raise ImportError(
        "The 'numpy' package is not installed. "
        "Install it with: pip install numpy"
    )

try:
    import soundfile as sf
except ImportError:
    print("Warning: soundfile not installed. Installing it will improve compatibility.")
    print("Run: pip install soundfile")
    sf = None

class WhisperService:
    def __init__(self):
        # Load model once at startup
        print("Loading Whisper model...")
        self.model = whisper.load_model("small")  # or "small" for better accuracy
        print("Whisper ready!")
        
        # Audio recording settings
        self.CHUNK = 1024
        self.FORMAT = pyaudio.paInt16
        self.CHANNELS = 1
        self.RATE = 16000
        self.recording = False
        self.frames = []
    
    def transcribe_audio(self, audio_path, language="ta"):
        """
        Transcribe audio file
        language: ta (Tamil), hi (Hindi), en (English)
        """
        try:
            # Try standard whisper transcription first
            result = self.model.transcribe(
                audio_path,
                language=language,
                task="transcribe",
                fp16=False  # Use CPU
            )
        except Exception as e:
            print(f"Standard transcription failed: {e}")
            print("Trying alternative method...")
            
            # Alternative: Load audio manually and transcribe
            if sf is not None:
                # Use soundfile to read audio
                audio_data, sample_rate = sf.read(audio_path)
                
                # Convert to mono if stereo
                if len(audio_data.shape) > 1:
                    audio_data = audio_data.mean(axis=1)
                
                # Resample to 16kHz if needed (Whisper expects 16kHz)
                if sample_rate != 16000:
                    # Simple resampling
                    duration = len(audio_data) / sample_rate
                    target_length = int(duration * 16000)
                    audio_data = np.interp(
                        np.linspace(0, len(audio_data), target_length),
                        np.arange(len(audio_data)),
                        audio_data
                    )
                
                # Normalize audio to float32 in range [-1, 1]
                audio_data = audio_data.astype(np.float32)
                if audio_data.max() > 1.0 or audio_data.min() < -1.0:
                    audio_data = audio_data / np.abs(audio_data).max()
                
                # Transcribe using the audio array
                result = self.model.transcribe(
                    audio_data,
                    language=language,
                    task="transcribe",
                    fp16=False
                )
            else:
                raise Exception("soundfile is required for alternative audio loading. Install with: pip install soundfile")
        
        return {
            "text": result["text"],
            "language": language,
            "segments": result["segments"]
        }
    
    def detect_language(self, audio_path):
        """Auto-detect language"""
        try:
            # Load audio using soundfile
            if sf is not None:
                audio_data, sample_rate = sf.read(audio_path)
                
                # Convert to mono if stereo
                if len(audio_data.shape) > 1:
                    audio_data = audio_data.mean(axis=1)
                
                # Resample to 16kHz if needed
                if sample_rate != 16000:
                    duration = len(audio_data) / sample_rate
                    target_length = int(duration * 16000)
                    audio_data = np.interp(
                        np.linspace(0, len(audio_data), target_length),
                        np.arange(len(audio_data)),
                        audio_data
                    )
                
                # Normalize
                audio_data = audio_data.astype(np.float32)
                if audio_data.max() > 1.0 or audio_data.min() < -1.0:
                    audio_data = audio_data / np.abs(audio_data).max()
                
                audio = audio_data
            else:
                audio = whisper.load_audio(audio_path)
            
            audio = whisper.pad_or_trim(audio)
            mel = whisper.log_mel_spectrogram(audio).to(self.model.device)
            _, probs = self.model.detect_language(mel)
            detected_lang = max(probs, key=probs.get)
            return detected_lang
        except Exception as e:
            print(f"Language detection failed: {e}")
            print("Falling back to transcription for language detection...")
            # Fallback: transcribe without language specification
            # Load audio manually
            if sf is not None:
                audio_data, sample_rate = sf.read(audio_path)
                if len(audio_data.shape) > 1:
                    audio_data = audio_data.mean(axis=1)
                if sample_rate != 16000:
                    duration = len(audio_data) / sample_rate
                    target_length = int(duration * 16000)
                    audio_data = np.interp(
                        np.linspace(0, len(audio_data), target_length),
                        np.arange(len(audio_data)),
                        audio_data
                    )
                audio_data = audio_data.astype(np.float32)
                if audio_data.max() > 1.0 or audio_data.min() < -1.0:
                    audio_data = audio_data / np.abs(audio_data).max()
                result = self.model.transcribe(audio_data, fp16=False)
            else:
                result = self.model.transcribe(audio_path, fp16=False)
            return result.get("language", "en")
    
    def record_audio(self, duration=5, output_file="recorded_audio.wav"):
        """
        Record audio from microphone for a specified duration
        duration: recording time in seconds
        output_file: path to save the recorded audio
        """
        print(f"Recording for {duration} seconds...")
        print("Speak now!")
        
        audio = pyaudio.PyAudio()
        
        # Open stream
        stream = audio.open(
            format=self.FORMAT,
            channels=self.CHANNELS,
            rate=self.RATE,
            input=True,
            frames_per_buffer=self.CHUNK
        )
        
        frames = []
        
        # Record audio
        for i in range(0, int(self.RATE / self.CHUNK * duration)):
            data = stream.read(self.CHUNK)
            frames.append(data)
            
            # Progress indicator
            if i % 10 == 0:
                print(".", end="", flush=True)
        
        print("\nRecording finished!")
        
        # Stop and close stream
        stream.stop_stream()
        stream.close()
        audio.terminate()
        
        # Save the recorded audio to file
        wf = wave.open(output_file, 'wb')
        wf.setnchannels(self.CHANNELS)
        wf.setsampwidth(audio.get_sample_size(self.FORMAT))
        wf.setframerate(self.RATE)
        wf.writeframes(b''.join(frames))
        wf.close()
        
        print(f"Audio saved to {output_file}")
        return output_file
    
    def start_recording(self):
        """Start recording audio (for press-to-stop functionality)"""
        self.recording = True
        self.frames = []
        
        print("Recording started... Press Enter to stop.")
        
        self.audio = pyaudio.PyAudio()
        self.stream = self.audio.open(
            format=self.FORMAT,
            channels=self.CHANNELS,
            rate=self.RATE,
            input=True,
            frames_per_buffer=self.CHUNK
        )
        
        # Record in a separate thread
        def record():
            while self.recording:
                try:
                    data = self.stream.read(self.CHUNK, exception_on_overflow=False)
                    self.frames.append(data)
                except Exception as e:
                    print(f"Recording error: {e}")
                    break
        
        self.record_thread = threading.Thread(target=record)
        self.record_thread.start()
    
    def stop_recording(self, output_file="recorded_audio.wav"):
        """Stop recording and save audio"""
        if not self.recording:
            print("No recording in progress")
            return None
        
        self.recording = False
        self.record_thread.join()
        
        # Stop and close stream
        self.stream.stop_stream()
        self.stream.close()
        self.audio.terminate()
        
        if not self.frames:
            print("No audio recorded")
            return None
        
        # Save the recorded audio to file
        wf = wave.open(output_file, 'wb')
        wf.setnchannels(self.CHANNELS)
        wf.setsampwidth(self.audio.get_sample_size(self.FORMAT))
        wf.setframerate(self.RATE)
        wf.writeframes(b''.join(self.frames))
        wf.close()
        
        print(f"Recording saved to {output_file}")
        return output_file
    
    def record_and_transcribe(self, duration=5, language="ta", auto_detect=False):
        """
        Record audio and transcribe it immediately
        duration: recording duration in seconds (ignored if using manual stop)
        language: target language for transcription
        auto_detect: if True, auto-detect language instead of using specified language
        """
        # Create temporary file for recording
        temp_file = tempfile.mktemp(suffix=".wav")
        
        # Record audio
        audio_file = self.record_audio(duration, temp_file)
        
        # Detect language if requested
        if auto_detect:
            print("Detecting language...")
            language = self.detect_language(audio_file)
            print(f"Detected language: {language}")
        
        # Transcribe
        print(f"Transcribing in {language}...")
        result = self.transcribe_audio(audio_file, language)
        
        # Clean up temp file
        try:
            os.remove(temp_file)
        except:
            pass
        
        return result
    
    def interactive_record_and_transcribe(self, language="ta", auto_detect=False):
        """
        Interactive recording - press Enter to stop
        """
        print("\n=== Interactive Voice Recording ===")
        print("Starting recording...")
        
        # Create temporary file
        temp_file = tempfile.mktemp(suffix=".wav")
        
        # Start recording
        self.start_recording()
        
        # Wait for user to press Enter
        input()
        
        # Stop recording
        audio_file = self.stop_recording(temp_file)
        
        if not audio_file:
            print("Recording failed")
            return None
        
        # Detect language if requested
        if auto_detect:
            print("Detecting language...")
            language = self.detect_language(audio_file)
            print(f"Detected language: {language}")
        
        # Transcribe
        print(f"Transcribing in {language}...")
        result = self.transcribe_audio(audio_file, language)
        
        # Clean up temp file
        try:
            os.remove(temp_file)
        except:
            pass
        
        return result

# Test it
if __name__ == "__main__":
    import os
    import sys
    
    print("\n=== Whisper Voice Recording & Transcription ===\n")
    print("Choose an option:")
    print("1. Record voice for fixed duration (5 seconds)")
    print("2. Interactive recording (press Enter to stop)")
    print("3. Transcribe existing audio file")
    print("4. Exit")
    
    choice = input("\nEnter your choice (1-4): ").strip()
    
    if choice == "4":
        print("Goodbye!")
        sys.exit(0)
    
    # Initialize service
    service = WhisperService()
    
    if choice == "1":
        # Fixed duration recording
        duration = input("Enter recording duration in seconds (default: 5): ").strip()
        duration = int(duration) if duration else 5
        
        language = input("Enter language code (ta/hi/en, default: ta): ").strip() or "ta"
        auto_detect = input("Auto-detect language? (y/n, default: n): ").strip().lower() == "y"
        
        result = service.record_and_transcribe(duration=duration, language=language, auto_detect=auto_detect)
        
        print("\n" + "="*50)
        print("TRANSCRIPTION RESULT")
        print("="*50)
        print(result["text"])
        print("="*50)
        
    elif choice == "2":
        # Interactive recording
        language = input("Enter language code (ta/hi/en, default: ta): ").strip() or "ta"
        auto_detect = input("Auto-detect language? (y/n, default: n): ").strip().lower() == "y"
        
        result = service.interactive_record_and_transcribe(language=language, auto_detect=auto_detect)
        
        if result:
            print("\n" + "="*50)
            print("TRANSCRIPTION RESULT")
            print("="*50)
            print(result["text"])
            print("="*50)
        
    elif choice == "3":
        # Transcribe existing file
        audio_file = input("Enter audio file path: ").strip()
        
        if not os.path.exists(audio_file):
            print(f"Error: Audio file '{audio_file}' not found!")
            sys.exit(1)
        
        language = input("Enter language code (ta/hi/en, default: ta): ").strip() or "ta"
        auto_detect = input("Auto-detect language? (y/n, default: n): ").strip().lower() == "y"
        
        if auto_detect:
            print("Detecting language...")
            language = service.detect_language(audio_file)
            print(f"Detected language: {language}")
        
        print(f"Transcribing {audio_file}...")
        result = service.transcribe_audio(audio_file, language=language)
        
        print("\n" + "="*50)
        print("TRANSCRIPTION RESULT")
        print("="*50)
        print(result["text"])
        print("="*50)
    
    else:
        print("Invalid choice!")