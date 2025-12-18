# backend/main.py
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
import shutil
import os
from datetime import datetime
import json

from whisper_service import WhisperService

# Optional services - load if available
try:
    from translation_service import TranslationService
    translation_service = TranslationService()
except Exception as e:
    print(f"Translation service not available: {e}")
    translation_service = None

try:
    from medical_ai_service_requests import MedicalAIService
    medical_ai = MedicalAIService()
except Exception as e:
    print(f"Medical AI service not available: {e}")
    medical_ai = None

try:
    from database import Database
    db = Database()
except Exception as e:
    print(f"Database service not available: {e}")
    db = None

app = FastAPI(title="Rural Health AI API")

# Enable CORS for Electron frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Whisper service (required for voice recording)
print("Initializing Whisper service...")
whisper_service = WhisperService()
print("✅ Voice recording service ready!")

# Pydantic models
class PatientInfo(BaseModel):
    name: str = None
    age: int = None
    gender: str = None
    village: str = None
    medical_history: str = None
    bp: str = None
    weight: float = None
    spo2: int = None

class TextSymptoms(BaseModel):
    text: str
    language: str = "ta"
    patient_info: PatientInfo = None

class VitalsInput(BaseModel):
    bp: str = None
    pulse: str = None
    temp: str = None
    rr: str = None
    spo2: str = None

class RecordingRequest(BaseModel):
    language: str = "en"
    auto_detect: bool = False

class TranscribeRequest(BaseModel):
    audio_data: str  # Base64 encoded audio
    language: str = "en"
    auto_detect: bool = False

# Get the directory where this script is located
import pathlib
BACKEND_DIR = pathlib.Path(__file__).parent
STATIC_DIR = BACKEND_DIR / "static"

# Mount static files directory
try:
    if STATIC_DIR.exists():
        app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")
except Exception as e:
    print(f"Could not mount static directory: {e}")

@app.get("/")
async def root():
    return {"status": "Rural Health AI Backend Running", "version": "1.0"}

@app.get("/recorder")
async def voice_recorder():
    """Serve the voice recorder web interface"""
    html_path = STATIC_DIR / "voice_recorder.html"
    if html_path.exists():
        return FileResponse(str(html_path))
    else:
        raise HTTPException(status_code=404, detail=f"Voice recorder not found at {html_path}")

@app.get("/health")
async def health_check():
    """Check if all services are ready"""
    return {
        "whisper": "ready" if whisper_service else "not available",
        "translation": "ready" if translation_service else "not available",
        "medical_ai": "ready" if medical_ai else "not available",
        "database": "ready" if db else "not available"
    }

@app.post("/api/analyze-audio")
async def analyze_audio(
    audio: UploadFile = File(...),
    patient_info: str = None,
    language: str = "en",
    auto_detect: bool = True
):
    """
    Process audio file:
    1. Speech to text (Whisper)
    2. Translate if needed
    3. Medical analysis (Llama)
    4. Save to database
    """
    temp_audio_path = None
    try:
        # Save uploaded audio temporarily
        file_ext = os.path.splitext(audio.filename)[1] if audio.filename else ".webm"
        temp_audio_path = f"temp_audio_{datetime.now().timestamp()}{file_ext}"
        with open(temp_audio_path, "wb") as buffer:
            shutil.copyfileobj(audio.file, buffer)
        
        # Parse patient info and clean up None/undefined values
        patient_data = {}
        if patient_info:
            try:
                patient_data = json.loads(patient_info)
                # Clean up None, "None", "undefined", empty strings
                patient_data = {
                    k: v for k, v in patient_data.items() 
                    if v is not None and v != "None" and v != "undefined" and v != ""
                }
            except:
                patient_data = {}
        
        # Step 1: Speech to Text with language detection
        print("Transcribing audio...")
        
        # Auto-detect language if requested
        if auto_detect:
            try:
                print("Auto-detecting language...")
                detected_lang = whisper_service.detect_language(temp_audio_path)
                print(f"Detected language: {detected_lang}")
                language = detected_lang
            except Exception as e:
                print(f"Language detection failed: {e}, using specified language: {language}")
        
        transcription = whisper_service.transcribe_audio(temp_audio_path, language=language)
        original_text = transcription["text"]
        detected_lang = language
        
        # Step 2: Translate to English for AI (if translation available)
        english_text = original_text
        if translation_service and detected_lang != "en":
            try:
                print("Translating...")
                english_text = translation_service.translate(original_text, src=detected_lang, dest='en')
            except Exception as e:
                print(f"Translation failed: {e}")
                english_text = original_text
        
        # Step 3: Medical Analysis (if available)
        analysis = None
        soap_note = None
        
        if medical_ai:
            try:
                print("Analyzing symptoms...")
                analysis = medical_ai.analyze_symptoms(english_text, patient_data)
                soap_note = medical_ai.generate_soap_note(analysis)
            except Exception as e:
                print(f"Medical AI analysis failed: {e}")
        
        if not analysis:
            # Create basic analysis
            analysis = {
                "symptoms": original_text,
                "language": detected_lang,
                "note": "AI analysis not available. Install required services for full analysis."
            }
            soap_note = f"""
SUBJECTIVE:
Patient reports ({detected_lang}): {original_text}
{f"English: {english_text}" if english_text != original_text else ""}

OBJECTIVE:
Patient Information:
- Name: {patient_data.get('name', 'N/A')}
- Age: {patient_data.get('age', 'N/A')}
- Gender: {patient_data.get('gender', 'N/A')}
- Location: {patient_data.get('village', 'N/A')}

ASSESSMENT:
[AI-powered medical analysis requires additional services]
Install with: pip install googletrans==4.0.0rc1 indictrans ollama

PLAN:
- Consult with qualified healthcare provider
- Document symptoms for doctor review
"""
        
        # Step 5: Save to database
        case_id = None
        if db:
            try:
                case_id = db.save_case({
                    "patient_info": patient_data,
                    "audio_path": temp_audio_path,
                    "tamil_text": original_text if detected_lang == "ta" else None,
                    "original_text": original_text,
                    "english_text": english_text,
                    "analysis": analysis,
                    "soap_note": soap_note,
                    "timestamp": datetime.now().isoformat()
                })
            except Exception as e:
                print(f"Database save failed: {e}")
        
        # Clean up (optional - keep for debugging)
        # if temp_audio_path and os.path.exists(temp_audio_path):
        #     os.remove(temp_audio_path)
        
        return {
            "case_id": case_id,
            "transcription": {
                "original": original_text,
                "language": detected_lang,
                "english": english_text if english_text != original_text else None
            },
            "analysis": analysis,
            "soap_note": soap_note
        }
    
    except Exception as e:
        print(f"Error in analyze_audio: {e}")
        import traceback
        traceback.print_exc()
        # Clean up on error
        if temp_audio_path and os.path.exists(temp_audio_path):
            try:
                os.remove(temp_audio_path)
            except:
                pass
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/analyze-text")
async def analyze_text(data: TextSymptoms):
    """
    Process text input (for direct typing)
    """
    try:
        # Translate if Tamil and translation service available
        if data.language == "ta" and translation_service:
            try:
                english_text = translation_service.translate(data.text, src='ta', dest='en')
            except:
                english_text = data.text
        else:
            english_text = data.text
        
        # Get patient data and clean up None/undefined values
        patient_data = {}
        if data.patient_info:
            patient_data = data.patient_info.model_dump()
            # Clean up None, "None", "undefined", empty strings
            patient_data = {
                k: v for k, v in patient_data.items() 
                if v is not None and v != "None" and v != "undefined" and v != ""
            }
        
        # Medical Analysis (if available)
        analysis = None
        soap_note = None
        
        if medical_ai:
            try:
                analysis = medical_ai.analyze_symptoms(english_text, patient_data)
                soap_note = medical_ai.generate_soap_note(analysis)
            except Exception as e:
                print(f"Medical AI analysis failed: {e}")
                # Create basic analysis
                analysis = {
                    "symptoms": data.text,
                    "note": "AI analysis not available. Translation and Medical AI services need to be installed."
                }
                soap_note = f"""
SUBJECTIVE:
{data.text}

NOTE: Full AI-powered medical analysis requires additional services to be installed.
Install with: pip install googletrans==4.0.0rc1 indictrans ollama
"""
        else:
            # Create basic response when AI not available
            analysis = {
                "symptoms": data.text,
                "original_language": data.language,
                "note": "Medical AI service not available. Install Ollama and required packages for AI analysis."
            }
            soap_note = f"""
SUBJECTIVE:
Patient reports: {data.text}

OBJECTIVE:
Patient Information:
- Name: {patient_data.get('name', 'N/A')}
- Age: {patient_data.get('age', 'N/A')}
- Gender: {patient_data.get('gender', 'N/A')}
- Location: {patient_data.get('village', 'N/A')}

ASSESSMENT:
[AI-powered medical analysis requires additional services]
Please install: pip install googletrans==4.0.0rc1 indictrans ollama

PLAN:
- Consult with qualified healthcare provider
- Document symptoms for doctor review
"""
        
        # Save to database
        case_id = None
        if db:
            try:
                case_id = db.save_case({
                    "patient_info": patient_data,
                    "original_text": data.text,
                    "english_text": english_text,
                    "analysis": analysis,
                    "soap_note": soap_note,
                    "timestamp": datetime.now().isoformat()
                })
            except Exception as e:
                print(f"Database save failed: {e}")
        
        return {
            "case_id": case_id,
            "transcription": {
                "original": data.text,
                "english": english_text if english_text != data.text else data.text
            },
            "analysis": analysis,
            "soap_note": soap_note
        }
    
    except Exception as e:
        print(f"Error in analyze_text: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/cases")
async def get_all_cases():
    """Get all patient cases (for doctor review)"""
    cases = db.get_all_cases()
    return {"cases": cases, "total": len(cases)}

@app.get("/api/cases/{case_id}")
async def get_case(case_id: int):
    """Get specific case details with patient information"""
    case = db.get_case(case_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    
    # Return case with proper structure for frontend
    return {
        "id": case.get('id'),
        "patient": case.get('patient', {}),
        "symptoms": case.get('symptoms', 'Not provided'),
        "audio_path": case.get('audio_path', 'Not provided'),
        "timestamp": case.get('timestamp') or case.get('created_at'),
        "severity": case.get('severity'),
        "soap_note": case.get('soap_note'),
        "analysis": case.get('analysis'),
        "patient_info": case.get('patient_info', {})  # For backward compatibility
    }

@app.get("/api/cases/patient/{patient_name}")
async def get_patient_history(patient_name: str):
    """Get all cases for a specific patient"""
    cases = db.get_patient_cases(patient_name)
    return {"cases": cases, "total": len(cases)}

@app.get("/api/patients/history/{patient_name}")
async def get_patient_history_summary(patient_name: str):
    """Get patient history summary with trends and analytics"""
    history = db.get_patient_history_summary(patient_name)
    if not history:
        raise HTTPException(status_code=404, detail="Patient not found")
    return history

@app.get("/api/patients/names")
async def get_all_patient_names():
    """Get list of all patient names for search/filter"""
    names = db.get_all_patient_names()
    return {"names": names, "total": len(names)}

@app.post("/api/export/{case_id}")
async def export_case(case_id: int):
    """Export case as PDF/Text for printing"""
    case = db.get_case(case_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    
    # Generate formatted report
    report = f"""
{'='*60}
PATIENT MEDICAL REPORT
{'='*60}

Case ID: {case['id']}
Date: {case['timestamp']}

PATIENT INFORMATION:
Name: {case.get('patient_info', {}).get('name', 'Unknown')}
Age: {case.get('patient_info', {}).get('age', 'Unknown')}
Gender: {case.get('patient_info', {}).get('gender', 'Unknown')}
Village: {case.get('patient_info', {}).get('village', 'Unknown')}

{case['soap_note']}

{'='*60}
AI-Generated Report - Please verify with clinical judgment
{'='*60}
"""
    return {"report": report, "case_id": case_id}

@app.post("/api/transcribe-audio-file")
async def transcribe_audio_file(
    audio: UploadFile = File(...),
    language: str = "en",
    auto_detect: bool = False
):
    """
    Transcribe uploaded audio file to text
    Supports: WAV, MP3, M4A, FLAC, OGG, WebM
    """
    import soundfile as sf
    import numpy as np
    import whisper
    import torch
    
    temp_audio_path = None
    converted_path = None
    
    try:
        # Save uploaded audio temporarily with correct extension
        file_ext = os.path.splitext(audio.filename)[1] if audio.filename else ".webm"
        temp_audio_path = f"temp_transcribe_{datetime.now().timestamp()}{file_ext}"
        
        with open(temp_audio_path, "wb") as buffer:
            shutil.copyfileobj(audio.file, buffer)
        
        print(f"Received audio file: {audio.filename}, saved as: {temp_audio_path}")
        
        # Convert audio to proper format using soundfile
        try:
            # Try to read with soundfile first
            audio_data, sample_rate = sf.read(temp_audio_path)
            print(f"Audio loaded: sample_rate={sample_rate}, shape={audio_data.shape}")
        except Exception as e:
            print(f"Soundfile failed, trying alternative method: {e}")
            # If soundfile fails, try loading as raw audio or use pydub
            try:
                from pydub import AudioSegment
                audio_segment = AudioSegment.from_file(temp_audio_path)
                
                # Convert to wav
                converted_path = f"converted_{datetime.now().timestamp()}.wav"
                audio_segment.export(converted_path, format="wav")
                
                # Read the converted file
                audio_data, sample_rate = sf.read(converted_path)
                print(f"Converted and loaded: sample_rate={sample_rate}")
            except Exception as e2:
                print(f"Conversion also failed: {e2}")
                raise HTTPException(
                    status_code=400, 
                    detail=f"Could not read audio file. Format may not be supported. Error: {str(e2)}"
                )
        
        # Convert to mono if stereo
        if len(audio_data.shape) > 1:
            audio_data = audio_data.mean(axis=1)
            print("Converted stereo to mono")
        
        # Resample to 16kHz if needed (Whisper expects 16kHz)
        if sample_rate != 16000:
            duration = len(audio_data) / sample_rate
            target_length = int(duration * 16000)
            audio_data = np.interp(
                np.linspace(0, len(audio_data), target_length),
                np.arange(len(audio_data)),
                audio_data
            )
            print(f"Resampled from {sample_rate}Hz to 16000Hz")
        
        # Normalize audio
        audio_data = audio_data.astype(np.float32)
        if audio_data.max() > 1.0 or audio_data.min() < -1.0:
            audio_data = audio_data / np.abs(audio_data).max()
        
        # Auto-detect language if requested
        if auto_detect:
            print("Auto-detecting language from audio data...")
            try:
                import whisper
                import torch
                
                # Ensure audio is the right length for Whisper (30 seconds max)
                audio_trimmed = whisper.pad_or_trim(audio_data.copy())
                
                # Convert to mel spectrogram
                mel = whisper.log_mel_spectrogram(audio_trimmed)
                
                # Move to the same device as the model
                if isinstance(whisper_service.model.device, torch.device):
                    mel = mel.to(whisper_service.model.device)
                else:
                    mel = mel.to(torch.device(whisper_service.model.device))
                
                # Detect language
                _, probs = whisper_service.model.detect_language(mel)
                detected_lang = max(probs, key=probs.get)
                language = detected_lang
                print(f"✅ Detected language: {language} (confidence: {probs[detected_lang]:.2%})")
            except Exception as e:
                print(f"⚠️ Language detection failed: {e}")
                print(f"Using specified language: {language}")
                import traceback
                traceback.print_exc()
        
        # Transcribe using the audio array directly
        print(f"Transcribing audio in {language}...")
        result = whisper_service.model.transcribe(
            audio_data,
            language=language,
            task="transcribe",
            fp16=False
        )
        
        # Clean up temp files
        try:
            if temp_audio_path and os.path.exists(temp_audio_path):
                os.remove(temp_audio_path)
            if converted_path and os.path.exists(converted_path):
                os.remove(converted_path)
        except:
            pass
        
        return {
            "success": True,
            "text": result["text"],
            "language": language,
            "segments": result.get("segments", [])
        }
    
    except HTTPException:
        raise
    except Exception as e:
        # Clean up on error
        try:
            if temp_audio_path and os.path.exists(temp_audio_path):
                os.remove(temp_audio_path)
            if converted_path and os.path.exists(converted_path):
                os.remove(converted_path)
        except:
            pass
        print(f"Transcription error: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/transcribe-base64")
async def transcribe_base64_audio(data: TranscribeRequest):
    """
    Transcribe base64-encoded audio data to text
    Useful for web-based audio recording
    """
    try:
        import base64
        
        # Decode base64 audio
        audio_bytes = base64.b64decode(data.audio_data)
        
        # Save temporarily
        temp_audio_path = f"temp_base64_{datetime.now().timestamp()}.wav"
        with open(temp_audio_path, "wb") as f:
            f.write(audio_bytes)
        
        # Auto-detect language if requested
        if data.auto_detect:
            print("Auto-detecting language...")
            detected_lang = whisper_service.detect_language(temp_audio_path)
            language = detected_lang
            print(f"Detected language: {language}")
        else:
            language = data.language
        
        # Transcribe
        print(f"Transcribing audio in {language}...")
        result = whisper_service.transcribe_audio(temp_audio_path, language=language)
        
        # Clean up
        try:
            os.remove(temp_audio_path)
        except:
            pass
        
        return {
            "success": True,
            "text": result["text"],
            "language": language,
            "segments": result["segments"]
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/supported-languages")
async def get_supported_languages():
    """Get list of supported languages for transcription"""
    return {
        "languages": [
            {"code": "en", "name": "English"},
            {"code": "ta", "name": "Tamil"},
            {"code": "hi", "name": "Hindi"},
            {"code": "te", "name": "Telugu"},
            {"code": "kn", "name": "Kannada"},
            {"code": "ml", "name": "Malayalam"},
            {"code": "bn", "name": "Bengali"},
            {"code": "gu", "name": "Gujarati"},
            {"code": "mr", "name": "Marathi"},
            {"code": "pa", "name": "Punjabi"},
            {"code": "ur", "name": "Urdu"},
            {"code": "es", "name": "Spanish"},
            {"code": "fr", "name": "French"},
            {"code": "de", "name": "German"},
            {"code": "zh", "name": "Chinese"},
            {"code": "ja", "name": "Japanese"},
            {"code": "ko", "name": "Korean"},
            {"code": "ar", "name": "Arabic"}
        ]
    }

class TranslateRequest(BaseModel):
    text: str
    source_lang: str = "en"
    target_lang: str = "ta"

@app.post("/api/translate")
async def translate_text_endpoint(data: TranslateRequest):
    """Translate text from one language to another"""
    try:
        if not translation_service:
            raise HTTPException(
                status_code=503,
                detail="Translation service not available. Please install googletrans: pip install googletrans==4.0.0rc1"
            )
        
        # Translate the text
        translated = translation_service.translate(
            data.text,
            src=data.source_lang,
            dest=data.target_lang
        )
        
        return {
            "success": True,
            "original_text": data.text,
            "translated_text": translated,
            "source_lang": data.source_lang,
            "target_lang": data.target_lang
        }
    except Exception as e:
        print(f"Translation error: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Translation failed: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)