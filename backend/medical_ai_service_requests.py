# backend/medical_ai_service_requests.py
import requests
import json
from datetime import datetime

class MedicalAIService:
    def __init__(self):
        self.model_name = "llama3.2:3b"  # Force use of 3b model
        self.model_initialized = False
        self.ollama_url = "http://localhost:11434"
        self.timeout = 180  # 3 minutes timeout for GPU inference
        print("Medical AI Service created (model will load on first use)")
        self._ensure_model_loaded()  # Load model immediately on startup
        
    def _ensure_model_loaded(self):
        """Load the model on startup"""
        if self.model_initialized:
            return
        
        print(f"✅ Using llama3.2:3b model with GPU acceleration")
        print(f"🔄 Loading {self.model_name} on GPU (this may take a moment)...")
        
        try:
            # Test the model with a simple message using requests
            test_payload = {
                "model": self.model_name,
                "messages": [{"role": "user", "content": "test"}],
                "stream": False,
                "options": {
                    "num_ctx": 2048,
                    "num_predict": 10
                    # Removed num_gpu: 0 to allow GPU usage
                }
            }
            
            response = requests.post(
                f"{self.ollama_url}/api/chat",
                json=test_payload,
                timeout=self.timeout
            )
            
            if response.status_code == 200:
                self.model_initialized = True
                print(f"✅ Medical AI ready with {self.model_name} on GPU!")
            else:
                raise Exception(f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            print(f"❌ Failed to load model: {e}")
            print("💡 Solutions:")
            print("  1. Make sure Ollama service is running")
            print("  2. Make sure llama3.2:3b is installed: ollama pull llama3.2:3b")
            print("  3. Restart Ollama service and try again")
            raise
    
    def analyze_symptoms(self, symptoms, patient_info=None):
        """
        Analyze symptoms and provide medical guidance using direct HTTP requests
        """
        # Ensure model is loaded before first use
        self._ensure_model_loaded()
        
        system_prompt = """You are an AI medical assistant for rural health workers in India.
Your role is to help ASHA workers and nurses make clinical decisions.

IMPORTANT GUIDELINES:
1. Use simple language suitable for health workers with basic medical training
2. Always highlight RED FLAGS that require immediate referral
3. Provide practical, actionable advice
4. Consider limited resources in rural settings
5. When in doubt, suggest referral to higher center
6. Structure your response clearly

Format your response as JSON with these fields:
{
  "transcription": "patient's symptoms in simple terms",
  "chief_complaint": "main problem",
  "differential_diagnosis": ["most likely", "consider", "rule out"],
  "severity": "LOW/MODERATE/HIGH/CRITICAL",
  "red_flags": ["list emergency signs if any"],
  "triage_decision": "TREAT_LOCAL or REFER_PHC or REFER_EMERGENCY",
  "immediate_actions": ["step 1", "step 2"],
  "questions_to_ask": ["clarifying questions"],
  "treatment_plan": "what to do",
  "when_to_refer": "conditions that need referral"
}
"""
        
        patient_context = ""
        if patient_info:
            patient_context = f"""
Patient Information:
- Age: {patient_info.get('age', 'Unknown')}
- Gender: {patient_info.get('gender', 'Unknown')}
- Previous conditions: {patient_info.get('history', 'None reported')}
"""
        
        user_prompt = f"""
{patient_context}

Patient Symptoms: {symptoms}

Analyze these symptoms and provide clinical guidance for a rural health worker.
"""
        
        # Make request using requests library
        payload = {
            "model": self.model_name,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            "stream": False,
            "format": "json",
            "options": {
                "temperature": 0.3,
                "top_p": 0.9,
                "num_ctx": 2048
                # Removed num_gpu: 0 to allow GPU usage
            }
        }
        
        try:
            response = requests.post(
                f"{self.ollama_url}/api/chat",
                json=payload,
                timeout=self.timeout  # Use 180 second timeout
            )
            
            if response.status_code == 200:
                result_data = response.json()
                message_content = result_data.get('message', {}).get('content', '{}')
                result = json.loads(message_content)
                return result
            else:
                raise Exception(f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            print(f"Error in analyze_symptoms: {e}")
            raise
    
    def generate_soap_note(self, analysis, vitals=None):
        """Generate structured SOAP note"""
        soap_template = f"""
SOAP NOTE - {analysis.get('chief_complaint', 'Unknown')}
Generated: {datetime.now().strftime('%Y-%m-%d %H:%M')}

S (SUBJECTIVE):
{analysis.get('transcription', '')}

O (OBJECTIVE):
"""
        if vitals:
            soap_template += f"""
Vitals:
- BP: {vitals.get('bp', 'Not recorded')}
- Pulse: {vitals.get('pulse', 'Not recorded')}
- Temp: {vitals.get('temp', 'Not recorded')}
- RR: {vitals.get('rr', 'Not recorded')}
- SpO2: {vitals.get('spo2', 'Not recorded')}
"""
        
        soap_template += f"""
A (ASSESSMENT):
Severity: {analysis.get('severity', 'Unknown')}
Differential Diagnosis:
"""
        for i, dx in enumerate(analysis.get('differential_diagnosis', []), 1):
            soap_template += f"{i}. {dx}\n"
        
        if analysis.get('red_flags'):
            soap_template += "\n⚠️ RED FLAGS:\n"
            for flag in analysis['red_flags']:
                soap_template += f"- {flag}\n"
        
        soap_template += f"""
P (PLAN):
Triage Decision: {analysis.get('triage_decision', 'Unknown')}
"""
        for action in analysis.get('immediate_actions', []):
            soap_template += f"- {action}\n"
        
        return soap_template
