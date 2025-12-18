import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Loader } from 'lucide-react';
import useStore from '../store/useStore';
import { analyzeAudio } from '../services/api';

const VoiceRecorder = () => {
  const {
    isRecording,
    setIsRecording,
    setAudioBlob,
    setTranscription,
    setAnalysis,
    setSoapNote,
    patient,
    selectedLanguage,
    autoDetectLanguage,
    setSelectedLanguage,
    setAutoDetectLanguage,
    loading,
    setLoading,
    error,
    setError,
  } = useStore();

  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    return () => {
      // Cleanup on unmount
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: 16000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });

      streamRef.current = stream;

      // Determine MIME type
      let mimeType = 'audio/webm';
      if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
        mimeType = 'audio/webm;codecs=opus';
      }

      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        setAudioBlob(audioBlob);
        await handleTranscription(audioBlob);
        
        // Stop all tracks
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      // Start timer
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Error accessing microphone:', err);
      setError('Could not access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
  };

  const handleTranscription = async (audioBlob) => {
    setLoading(true);
    setError(null);
    
    try {
      // Prepare patient info for analysis (only include non-empty values)
      const patientInfo = {};
      if (patient.name && patient.name.trim()) patientInfo.name = patient.name.trim();
      if (patient.age) patientInfo.age = parseInt(patient.age);
      if (patient.gender) patientInfo.gender = patient.gender;
      if (patient.village && patient.village.trim()) patientInfo.village = patient.village.trim();
      if (patient.medicalHistory && patient.medicalHistory.trim()) patientInfo.medical_history = patient.medicalHistory.trim();
      if (patient.bp && patient.bp.trim()) patientInfo.bp = patient.bp.trim();
      if (patient.weight) patientInfo.weight = parseFloat(patient.weight);
      if (patient.spo2) patientInfo.spo2 = parseInt(patient.spo2);

      // Call the full analysis API (transcribe + translate + AI analysis)
      const result = await analyzeAudio(audioBlob, patientInfo, selectedLanguage, autoDetectLanguage);
      
      // Update transcription
      if (result.transcription) {
        setTranscription({
          text: result.transcription.original || result.transcription.text || '',
          language: result.transcription.language || selectedLanguage,
          segments: result.transcription.segments || [],
        });
      }
      
      // Update AI analysis results
      if (result.analysis) {
        setAnalysis(result.analysis);
      }
      
      // Update SOAP note
      if (result.soap_note) {
        setSoapNote(result.soap_note);
      }
      
    } catch (err) {
      console.error('Analysis error:', err);
      setError(err.response?.data?.detail || 'Analysis failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Voice Recording</h2>

      {/* Language Selection */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Select Language
        </label>
        <select
          value={selectedLanguage}
          onChange={(e) => setSelectedLanguage(e.target.value)}
          disabled={autoDetectLanguage || isRecording}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <option value="en">English</option>
          <option value="ta">Tamil (தமிழ்)</option>
          <option value="hi">Hindi (हिन्दी)</option>
          <option value="te">Telugu (తెలుగు)</option>
          <option value="kn">Kannada (ಕನ್ನಡ)</option>
          <option value="ml">Malayalam (മലയാളം)</option>
          <option value="bn">Bengali (বাংলা)</option>
          <option value="gu">Gujarati (ગુજરાતી)</option>
          <option value="mr">Marathi (मराठी)</option>
          <option value="pa">Punjabi (ਪੰਜਾਬੀ)</option>
          <option value="ur">Urdu (اردو)</option>
        </select>

        <label className="flex items-center mt-3 cursor-pointer">
          <input
            type="checkbox"
            checked={autoDetectLanguage}
            onChange={(e) => setAutoDetectLanguage(e.target.checked)}
            disabled={isRecording}
            className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500 disabled:opacity-50"
          />
          <span className="ml-2 text-sm text-gray-700">Auto-detect language</span>
        </label>
      </div>

      {/* Recording Button */}
      <div className="flex flex-col items-center py-8">
        <button
          onClick={isRecording ? stopRecording : startRecording}
          disabled={loading}
          className={`w-32 h-32 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg ${
            isRecording
              ? 'bg-red-500 hover:bg-red-600 animate-pulse'
              : 'bg-gradient-to-br from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700'
          } ${loading ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105'}`}
        >
          {loading ? (
            <Loader className="w-12 h-12 text-white animate-spin" />
          ) : isRecording ? (
            <Square className="w-12 h-12 text-white" />
          ) : (
            <Mic className="w-12 h-12 text-white" />
          )}
        </button>

        <div className="mt-6 text-center">
          {isRecording ? (
            <>
              <p className="text-lg font-semibold text-red-600">Recording...</p>
              <p className="text-3xl font-mono font-bold text-gray-800 mt-2">
                {formatTime(recordingTime)}
              </p>
              <p className="text-sm text-gray-500 mt-2">Click to stop recording</p>
            </>
          ) : loading ? (
            <>
              <p className="text-lg font-semibold text-blue-600">Processing...</p>
              <p className="text-sm text-gray-500 mt-2">Transcribing and analyzing your audio</p>
            </>
          ) : (
            <>
              <p className="text-lg text-gray-700">Ready to record</p>
              <p className="text-sm text-gray-500 mt-2">Click the microphone to start</p>
            </>
          )}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mt-4 p-4 bg-red-50 border-l-4 border-red-500 rounded">
          <p className="text-red-700 text-sm">{error}</p>
        </div>
      )}

      {/* Instructions */}
      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <h3 className="font-semibold text-blue-900 mb-2">💡 Tips for best results:</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Speak clearly and at a moderate pace</li>
          <li>• Find a quiet environment</li>
          <li>• Record for at least 3-5 seconds</li>
          <li>• Describe symptoms in detail</li>
        </ul>
      </div>
    </div>
  );
};

export default VoiceRecorder;
