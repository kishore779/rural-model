import { create } from 'zustand';

const useStore = create((set, get) => ({
  // Patient information
  patient: {
    name: '',
    age: '',
    gender: '',
    village: '',
    medicalHistory: '',
    bp: '',
    weight: '',
    spo2: '',
  },
  setPatient: (patient) => set({ patient }),
  updatePatient: (field, value) =>
    set((state) => ({
      patient: { ...state.patient, [field]: value },
    })),

  // Multi-step form state
  currentStep: 1, // 1 = patient details, 2 = symptoms
  setCurrentStep: (step) => set({ currentStep: step }),

  // Recording state
  isRecording: false,
  audioBlob: null,
  setIsRecording: (isRecording) => set({ isRecording }),
  setAudioBlob: (audioBlob) => set({ audioBlob }),

  // Transcription
  transcription: {
    text: '',
    language: '',
    segments: [],
  },
  setTranscription: (transcription) => set({ transcription }),

  // Analysis results
  analysis: null,
  soapNote: null,
  setAnalysis: (analysis) => set({ analysis }),
  setSoapNote: (soapNote) => set({ soapNote }),

  // UI state
  currentTab: 'voice', // 'voice' | 'text' | 'history'
  setCurrentTab: (tab) => set({ currentTab: tab }),
  
  loading: false,
  setLoading: (loading) => set({ loading }),
  
  error: null,
  setError: (error) => set({ error }),

  // Language settings
  selectedLanguage: 'en',
  autoDetectLanguage: true,  // Enable auto-detect by default
  setSelectedLanguage: (language) => set({ selectedLanguage: language }),
  setAutoDetectLanguage: (autoDetect) => set({ autoDetectLanguage: autoDetect }),

  // Cases history
  cases: [],
  setCases: (cases) => set({ cases }),
  selectedCase: null,
  setSelectedCase: (caseItem) => set({ selectedCase: caseItem }),

  // Reset functions
  resetPatient: () =>
    set({
      patient: {
        name: '',
        age: '',
        gender: '',
        village: '',
        medicalHistory: '',
        bp: '',
        weight: '',
        spo2: '',
      },
      currentStep: 1,
    }),
  
  resetAnalysis: () =>
    set({
      transcription: { text: '', language: '', segments: [] },
      analysis: null,
      soapNote: null,
      audioBlob: null,
    }),

  resetAll: () =>
    set({
      patient: {
        name: '',
        age: '',
        gender: '',
        village: '',
        medicalHistory: '',
        bp: '',
        weight: '',
        spo2: '',
      },
      currentStep: 1,
      isRecording: false,
      audioBlob: null,
      transcription: { text: '', language: '', segments: [] },
      analysis: null,
      soapNote: null,
      loading: false,
      error: null,
    }),
}));

export default useStore;
