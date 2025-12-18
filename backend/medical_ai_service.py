# backend/medical_ai_service.py
import ollama
import json
from datetime import datetime

class MedicalAIService:
    def __init__(self):
        self.model_name = "llama3.2:3b"
        self.model_initialized = False
        # Set a longer timeout (180 seconds) for model loading and inference
        self.client = ollama.Client(host='127.0.0.1:11434', timeout=180)
        print("Medical AI Service created.")
        self._initialize_model()

    def _initialize_model(self):
        """Eagerly load the model on startup after verifying the connection."""
        if self.model_initialized:
            return

        # 1. First, verify the connection to the Ollama server
        try:
            print("Step 1: Checking connection to Ollama server at http://127.0.0.1:11434...")
            self.client.list() # A simple command to check if the server is responsive
            print("✅ Connection to Ollama successful.")
        except Exception as e:
            print("❌ FATAL: Could not connect to Ollama server.")
            print("   Please ensure the Ollama application is running.")
            print(f"   Error details: {e}")
            raise RuntimeError("Ollama server not found. Please start the Ollama application.") from e

        # 2. Now, proceed with loading the model
        print(f"Step 2: Loading model '{self.model_name}' on GPU...")
        
        try:
            # A simple test chat to confirm the model is loaded and working
            self.client.chat(
                model=self.model_name,
                messages=[{"role": "user", "content": "test"}],
                options={"num_predict": 5}
            )
            self.model_initialized = True
            print(f"✅ Medical AI ready with {self.model_name} on GPU!")
        except Exception as e:
            print(f"❌ FATAL: Failed to load model '{self.model_name}'.")
            if "model not found" in str(e).lower():
                print(f"   Error: The model '{self.model_name}' is not installed.")
                print(f"   Please run this command in your terminal: ollama pull {self.model_name}")
            else:
                print("   Error: The model may be too large for your GPU memory or there could be an issue with the Ollama installation.")
            print(f"   Full error details: {e}")
            raise RuntimeError(f"Failed to load Ollama model '{self.model_name}'.") from e

    def analyze_symptoms(self, symptoms, patient_info=None):
        """
        Analyze symptoms and provide medical guidance.
        Assumes model is already loaded.
        """
        if not self.model_initialized:
            raise RuntimeError("Medical AI model is not initialized. Check backend logs for startup errors.")
        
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
  "when_to_refer": "conditions that need referral",
  "soap_note": "structured clinical note"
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
        
        response = self.client.chat(
            model=self.model_name,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            format="json",  # Request JSON output
            options={
                "temperature": 0.3,  # Lower = more consistent
                "top_p": 0.9,
            }
        )
        
        result = json.loads(response['message']['content'])
        return result
    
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

# Test it
if __name__ == "__main__":
    ai = MedicalAIService()
    result = ai.analyze_symptoms(
        "Chest pain with sweating for 30 minutes",
        patient_info={"age": 45, "gender": "Male"}
    )
    print(json.dumps(result, indent=2))