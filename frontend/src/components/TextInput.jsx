import React, { useState } from 'react';
import { Send, Loader } from 'lucide-react';
import useStore from '../store/useStore';
import { analyzeText } from '../services/api';

const TextInput = () => {
  const [text, setText] = useState('');
  const {
    patient,
    selectedLanguage,
    setSelectedLanguage,
    setTranscription,
    setAnalysis,
    setSoapNote,
    loading,
    setLoading,
    error,
    setError,
  } = useStore();

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!text.trim()) {
      setError('Please enter symptoms description');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Prepare patient info (only include non-empty values)
      const patientData = {};
      if (patient.name && patient.name.trim()) patientData.name = patient.name.trim();
      if (patient.age) patientData.age = parseInt(patient.age);
      if (patient.gender) patientData.gender = patient.gender;
      if (patient.village && patient.village.trim()) patientData.village = patient.village.trim();
      if (patient.medicalHistory && patient.medicalHistory.trim()) patientData.medical_history = patient.medicalHistory.trim();
      if (patient.bp && patient.bp.trim()) patientData.bp = patient.bp.trim();
      if (patient.weight) patientData.weight = parseFloat(patient.weight);
      if (patient.spo2) patientData.spo2 = parseInt(patient.spo2);

      const result = await analyzeText(text, selectedLanguage, patientData);

      // Update store with results
      setTranscription({
        text: result.transcription?.original || text,
        language: selectedLanguage,
        segments: [],
      });

      if (result.analysis) {
        setAnalysis(result.analysis);
      }

      if (result.soap_note) {
        setSoapNote(result.soap_note);
      }

      // Clear text input
      setText('');
    } catch (err) {
      console.error('Analysis error:', err);
      setError(err.response?.data?.detail || 'Analysis failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Text Input</h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Language Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Language
          </label>
          <select
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            disabled={loading}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50"
          >
            <option value="en">English</option>
            <option value="ta">Tamil (தமிழ்)</option>
            <option value="hi">Hindi (हिन्दी)</option>
            <option value="te">Telugu (తెలుగు)</option>
            <option value="kn">Kannada (ಕನ್ನಡ)</option>
            <option value="ml">Malayalam (മലയാളം)</option>
          </select>
        </div>

        {/* Text Area */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Describe Symptoms
          </label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Describe patient symptoms, complaints, and observations..."
            rows="8"
            disabled={loading}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none disabled:opacity-50"
          />
          <p className="text-sm text-gray-500 mt-2">
            {text.length} characters
          </p>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || !text.trim()}
          className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white font-semibold py-3 px-6 rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader className="w-5 h-5 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <Send className="w-5 h-5" />
              Analyze Symptoms
            </>
          )}
        </button>

        {/* Error Message */}
        {error && (
          <div className="p-4 bg-red-50 border-l-4 border-red-500 rounded">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}
      </form>

      {/* Instructions */}
      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <h3 className="font-semibold text-blue-900 mb-2">📝 Tips for text input:</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Be specific about symptoms and duration</li>
          <li>• Mention pain location and intensity</li>
          <li>• Include relevant observations (fever, rash, etc.)</li>
          <li>• Note any recent changes or events</li>
        </ul>
      </div>
    </div>
  );
};

export default TextInput;
