# backend/translation_service.py
"""
Hybrid Translation Service - Works both ONLINE and OFFLINE
Uses googletrans when internet is available, falls back to comprehensive dictionary offline
"""

try:
    from googletrans import Translator
    GOOGLETRANS_AVAILABLE = True
except ImportError:
    GOOGLETRANS_AVAILABLE = False
    print("⚠️ googletrans not installed. Install with: pip install googletrans==4.0.0rc1")

class TranslationService:
    def __init__(self):
        print("🔄 Initializing Hybrid Translation Service...")
        
        # Try to initialize Google Translator
        self.translator = None
        self.online_mode = False
        
        if GOOGLETRANS_AVAILABLE:
            try:
                self.translator = Translator()
                self.online_mode = True
                print("✅ Online translation available (Google Translate)")
            except Exception as e:
                print(f"⚠️ Google Translate unavailable: {e}")
                print("📚 Falling back to offline dictionary mode")
        else:
            print("📚 Using offline dictionary mode only")
        
        # Comprehensive offline dictionary for medical terms
        self.translation_dict = self._build_translation_dictionary()
        print(f"✅ Translation Service ready! Dictionary: {len(self.translation_dict)} entries")
    
    def _build_translation_dictionary(self):
        """Build comprehensive bidirectional translation dictionary"""
        # English to Regional Languages
        en_to_regional = {
            # Medical Symptoms & Conditions
            "fever": {"ta": "காய்ச்சல்", "hi": "बुखार", "te": "జ్వరం", "kn": "ಜ್ವರ", "ml": "പനി"},
            "cough": {"ta": "இருமல்", "hi": "खांसी", "te": "దగ్గు", "kn": "ಕೆಮ್ಮು", "ml": "ചുമ"},
            "cold": {"ta": "சளி", "hi": "सर्दी", "te": "చలి", "kn": "ಶೀತ", "ml": "ജലദോഷം"},
            "headache": {"ta": "தலைவலி", "hi": "सिर दर्द", "te": "తలనొప్పి", "kn": "ತಲೆನೋವು", "ml": "തലവേദന"},
            "stomach pain": {"ta": "வயிற்று வலி", "hi": "पेट दर्द", "te": "కడుపు నొప్పి", "kn": "ಹೊಟ್ಟೆ ನೋವು", "ml": "വയറുവേദന"},
            "abdominal pain": {"ta": "வயிற்று வலி", "hi": "पेट दर्द", "te": "కడుపు నొప్పి", "kn": "ಹೊಟ್ಟೆ ನೋವು", "ml": "വയറുവേദന"},
            "chest pain": {"ta": "நெஞ்சு வலி", "hi": "सीने में दर्द", "te": "ఛాతీ నొప్పి", "kn": "ಎದೆ ನೋವು", "ml": "നെഞ്ചുവേദന"},
            "vomiting": {"ta": "வாந்தி", "hi": "उल्टी", "te": "వాంతులు", "kn": "ವಾಂತಿ", "ml": "ഛർദ്ദി"},
            "nausea": {"ta": "குமட்டல்", "hi": "जी मिचलाना", "te": "వాంతులు", "kn": "ವಾಕರಿಕೆ", "ml": "ഓക്കാനം"},
            "dizziness": {"ta": "தலைச்சுற்றல்", "hi": "चक्कर", "te": "తల తిరగడం", "kn": "ತಲೆತಿರುಗುವಿಕೆ", "ml": "തലകറക്കം"},
            "fatigue": {"ta": "சோர்வு", "hi": "थकान", "te": "అలసట", "kn": "ಆಯಾಸ", "ml": "ക്ഷീണം"},
            "weakness": {"ta": "பலவீனம்", "hi": "कमजोरी", "te": "బలహీనత", "kn": "ದುರ್ಬಲತೆ", "ml": "ബലഹീനത"},
            "diarrhea": {"ta": "வயிற்றுப்போக்கு", "hi": "दस्त", "te": "విరేచనాలు", "kn": "ಅತಿಸಾರ", "ml": "വയറിളക്കം"},
            "constipation": {"ta": "மலச்சிக்கல்", "hi": "कब्ज", "te": "మలబద్ధకం", "kn": "ಮಲಬದ್ಧತೆ", "ml": "മലബന്ധം"},
            "pain": {"ta": "வலி", "hi": "दर्द", "te": "నొప్పి", "kn": "ನೋವು", "ml": "വേദന"},
            "body pain": {"ta": "உடல் வலி", "hi": "शरीर में दर्द", "te": "శరీర నొప్పి", "kn": "ದೇಹದ ನೋವು", "ml": "ശരീരവേദന"},
            "joint pain": {"ta": "மூட்டு வலி", "hi": "जोड़ों का दर्द", "te": "కీళ్ళ నొప్పి", "kn": "ಜಂಟಿ ನೋವು", "ml": "സന്ധിവേദന"},
            "back pain": {"ta": "முதுகு வலி", "hi": "पीठ दर्द", "te": "వీపు నొప్పి", "kn": "ಬೆನ್ನು ನೋವು", "ml": "നടുവേദന"},
            "breathing difficulty": {"ta": "மூச்சுத் திணறல்", "hi": "सांस लेने में कठिनाई", "te": "శ్వాస ఇబ్బంది", "kn": "ಉಸಿರಾಟದ ತೊಂದರೆ", "ml": "ശ്വാസതടസ്സം"},
            "shortness of breath": {"ta": "மூச்சுத் திணறல்", "hi": "सांस फूलना", "te": "శ్వాస ఇబ్బంది", "kn": "ಉಸಿರಾಟದ ತೊಂದರೆ", "ml": "ശ്വാസതടസ്സം"},
            "sweating": {"ta": "வியர்வை", "hi": "पसीना", "te": "చెమట", "kn": "ಬೆವರು", "ml": "വിയർപ്പ്"},
            "insomnia": {"ta": "தூக்கமின்மை", "hi": "नींद न आना", "te": "నిద్రలేమి", "kn": "ನಿದ್ರಾಹೀನತೆ", "ml": "ഉറക്കമില്ലായ്മ"},
            "blood pressure": {"ta": "இரத்த அழுத்தம்", "hi": "रक्तचाप", "te": "రక్తపోటు", "kn": "ರಕ್ತದೊತ್ತಡ", "ml": "രക്തസമ്മർദ്ദം"},
            "diabetes": {"ta": "நீரிழிவு நோய்", "hi": "मधुमेह", "te": "మధుమేహం", "kn": "ಮಧುಮೇಹ", "ml": "പ്രമേഹം"},
            "asthma": {"ta": "ஆஸ்துமா", "hi": "दमा", "te": "ఆస్తమా", "kn": "ಆಸ್ತಮಾ", "ml": "ആസ്ത്മ"},
            "allergy": {"ta": "ஒவ்வாமை", "hi": "एलर्जी", "te": "అలెర్జీ", "kn": "ಅಲರ್ಜಿ", "ml": "അലർജി"},
            
            # SOAP Note Components
            "subjective": {"ta": "அகவயமான தகவல்", "hi": "व्यक्तिपरक", "te": "ఆత్మాశ్రయ", "kn": "ವ್ಯಕ್ತಿನಿಷ್ಠ", "ml": "ആത്മനിഷ്ഠമായ"},
            "objective": {"ta": "புறவயமான தகவல்", "hi": "वस्तुनिष्ठ", "te": "వస్తుబద్ధమైన", "kn": "ವಸ್ತುನಿಷ್ಠ", "ml": "വസ്തുനിഷ്ഠ"},
            "assessment": {"ta": "மதிப்பீடு", "hi": "मूल्यांकन", "te": "అంచనా", "kn": "ಮೌಲ್ಯಮಾಪನ", "ml": "വിലയിരുത്തൽ"},
            "plan": {"ta": "திட்டம்", "hi": "योजना", "te": "ప్రణాళిక", "kn": "ಯೋಜನೆ", "ml": "പദ്ധതി"},
            "diagnosis": {"ta": "நோயறிதல்", "hi": "निदान", "te": "రోగనిర్ధారణ", "kn": "ರೋಗನಿರ್ಣಯ", "ml": "രോഗനിർണയം"},
            "treatment": {"ta": "சிகிச்சை", "hi": "उपचार", "te": "చికిత్స", "kn": "ಚಿಕಿತ್ಸೆ", "ml": "ചികിത്സ"},
            "medication": {"ta": "மருந்து", "hi": "दवा", "te": "మందు", "kn": "ಔಷಧಿ", "ml": "മരുന്ന്"},
            "recommendation": {"ta": "பரிந்துரை", "hi": "सिफारिश", "te": "సిఫార్సు", "kn": "ಶಿಫಾರಸು", "ml": "ശുപാർശ"},
            
            # Medical Terms
            "patient": {"ta": "நோயாளி", "hi": "रोगी", "te": "రోగి", "kn": "ರೋಗಿ", "ml": "രോഗി"},
            "doctor": {"ta": "மருத்துவர்", "hi": "डॉक्टर", "te": "వైద్యుడు", "kn": "ವೈದ್ಯ", "ml": "ഡോക്ടർ"},
            "hospital": {"ta": "மருத்துவமனை", "hi": "अस्पताल", "te": "ఆసుపత్రి", "kn": "ಆಸ್ಪತ್ರೆ", "ml": "ആശുപത്രി"},
            "emergency": {"ta": "அவசரம்", "hi": "आपातकाल", "te": "అత్యవసరం", "kn": "ತುರ್ತು", "ml": "അടിയന്തരം"},
            "severe": {"ta": "கடுமையான", "hi": "गंभीर", "te": "తీవ్రమైన", "kn": "ತೀವ್ರ", "ml": "ഗുരുതരമായ"},
            "mild": {"ta": "லேசான", "hi": "हल्का", "te": "తేలికైన", "kn": "ಸೌಮ್ಯ", "ml": "നേരിയ"},
            "moderate": {"ta": "மிதமான", "hi": "मध्यम", "te": "మితమైన", "kn": "ಮಧ್ಯಮ", "ml": "മിതമായ"},
            "critical": {"ta": "ஆபத்தான", "hi": "गंभीर", "te": "క్లిష్టమైన", "kn": "ನಿರ್ಣಾಯಕ", "ml": "ഗുരുതരമായ"},
        }
        
        # Create bidirectional dictionary
        full_dict = {}
        
        # English to Regional
        for eng, translations in en_to_regional.items():
            for lang_code, regional_text in translations.items():
                key = f"{eng}||en||{lang_code}"
                full_dict[key] = regional_text
        
        # Regional to English (reverse)
        for eng, translations in en_to_regional.items():
            for lang_code, regional_text in translations.items():
                key = f"{regional_text}||{lang_code}||en"
                full_dict[key] = eng
        
        return full_dict
    
    def translate(self, text, src='en', dest='ta'):
        """
        Translate text - tries online first, falls back to offline dictionary
        
        Args:
            text: Text to translate
            src: Source language code
            dest: Destination language code
        
        Returns:
            Translated text
        """
        if not text or text.strip() == '':
            return text
        
        # Normalize text
        text_clean = text.strip()
        
        # Try offline dictionary first (faster)
        dict_key = f"{text_clean.lower()}||{src}||{dest}"
        if dict_key in self.translation_dict:
            print(f"✅ Dictionary hit: {text_clean} -> {self.translation_dict[dict_key]}")
            return self.translation_dict[dict_key]
        
        # Try online translation if available
        if self.translator and self.online_mode:
            try:
                result = self.translator.translate(text_clean, src=src, dest=dest)
                if result and result.text:
                    print(f"✅ Online translation: {text_clean} -> {result.text}")
                    return result.text
            except Exception as e:
                print(f"⚠️ Online translation failed: {e}")
                self.online_mode = False  # Disable online mode if it fails
        
        # If all else fails, return original text
        print(f"⚠️ No translation available for: {text_clean}")
        return text
    
    def tamil_to_english(self, tamil_text):
        """Quick method for Tamil to English translation"""
        return self.translate(tamil_text, src='ta', dest='en')
    
    def english_to_tamil(self, english_text):
        """Quick method for English to Tamil translation"""
        return self.translate(english_text, src='en', dest='ta')