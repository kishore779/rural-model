import axios from 'axios';

const API_BASE_URL = 'http://127.0.0.1:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Health check
export const checkHealth = async () => {
  const response = await api.get('/health');
  return response.data;
};

// Transcribe audio file
export const transcribeAudio = async (audioBlob, language = 'en', autoDetect = false) => {
  const formData = new FormData();
  formData.append('audio', audioBlob, 'recording.webm');

  const response = await api.post(
    `/api/transcribe-audio-file?language=${language}&auto_detect=${autoDetect}`,
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  );
  return response.data;
};

// Analyze audio (full workflow: transcribe + translate + AI analysis)
export const analyzeAudio = async (audioBlob, patientInfo = {}, language = 'en', autoDetect = true) => {
  const formData = new FormData();
  formData.append('audio', audioBlob, 'recording.webm');
  
  if (Object.keys(patientInfo).length > 0) {
    formData.append('patient_info', JSON.stringify(patientInfo));
  }

  const response = await api.post(
    `/api/analyze-audio?language=${language}&auto_detect=${autoDetect}`,
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  );
  return response.data;
};

// Analyze text symptoms
export const analyzeText = async (text, language = 'ta', patientInfo = {}) => {
  const response = await api.post('/api/analyze-text', {
    text,
    language,
    patient_info: patientInfo,
  });
  return response.data;
};

// Get all cases
export const getAllCases = async () => {
  const response = await api.get('/api/cases');
  return response.data;
};

// Get specific case
export const getCase = async (caseId) => {
  const response = await api.get(`/api/cases/${caseId}`);
  return response.data;
};

// Get patient history
export const getPatientHistory = async (patientName) => {
  const response = await api.get(`/api/cases/patient/${patientName}`);
  return response.data;
};

// Export case
export const exportCase = async (caseId) => {
  const response = await api.post(`/api/export/${caseId}`);
  return response.data;
};

// Get supported languages
export const getSupportedLanguages = async () => {
  const response = await api.get('/api/supported-languages');
  return response.data;
};

// Translate text
export const translateText = async (text, sourceLang = 'en', targetLang = 'ta') => {
  const response = await api.post('/api/translate', {
    text,
    source_lang: sourceLang,
    target_lang: targetLang,
  });
  return response.data;
};

// Get patient history summary with analytics
export const getPatientHistorySummary = async (patientName) => {
  const response = await api.get(`/api/patients/history/${patientName}`);
  return response.data;
};

// Get all patient names
export const getAllPatientNames = async () => {
  const response = await api.get('/api/patients/names');
  return response.data;
};

export default api;
