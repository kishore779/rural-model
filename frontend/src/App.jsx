import React, { useEffect, useState } from 'react';
import { Mic, FileText, History, User, Activity, AlertCircle, TrendingUp, BarChart3 } from 'lucide-react';
import useStore from './store/useStore';
import VoiceRecorder from './components/VoiceRecorder';
import TextInput from './components/TextInput';
import PatientForm from './components/PatientForm';
import AnalysisDisplay from './components/AnalysisDisplay';
import CaseHistory from './components/CaseHistory';
import PatientHistory from './components/PatientHistory';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import { checkHealth } from './services/api';

function App() {
  const { currentTab, setCurrentTab, resetAll, currentStep, setCurrentStep } = useStore();
  const [backendStatus, setBackendStatus] = useState(null);
  const [checkingHealth, setCheckingHealth] = useState(true);

  useEffect(() => {
    checkBackendHealth();
    const interval = setInterval(checkBackendHealth, 30000); // Check every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const checkBackendHealth = async () => {
    try {
      const health = await checkHealth();
      setBackendStatus(health);
    } catch (err) {
      console.error('Backend health check failed:', err);
      setBackendStatus({ error: true });
    } finally {
      setCheckingHealth(false);
    }
  };

  const tabs = [
    { id: 'voice', label: 'Voice Recording', icon: Mic },
    { id: 'text', label: 'Text Input', icon: FileText },
    { id: 'history', label: 'Case History', icon: History },
    { id: 'patient-history', label: 'Patient Tracking', icon: TrendingUp },
    { id: 'analytics', label: 'Disease Analytics', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Activity className="w-8 h-8 text-blue-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-800">
                  Rural Health AI
                </h1>
                <p className="text-sm text-gray-500">Medical Assistant System</p>
              </div>
            </div>

            {/* Backend Status */}
            <div className="flex items-center gap-4">
              {checkingHealth ? (
                <span className="text-sm text-gray-400">Checking backend...</span>
              ) : backendStatus?.error ? (
                <div className="flex items-center gap-2 px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm">
                  <AlertCircle className="w-4 h-4" />
                  Backend Offline
                </div>
              ) : (
                <div className="text-sm">
                  <div className="flex items-center gap-2 px-3 py-1 bg-green-100 text-green-700 rounded-full">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    Backend Online
                  </div>
                  {backendStatus && (
                    <div className="text-xs text-gray-500 mt-1 text-right">
                      Whisper: {backendStatus.whisper}
                    </div>
                  )}
                </div>
              )}

              <button
                onClick={resetAll}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
              >
                New Case
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Tab Navigation */}
        <div className="flex gap-2 mb-6 bg-white rounded-lg p-2 shadow-sm">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setCurrentTab(tab.id)}
                className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
                  currentTab === tab.id
                    ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-md'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Icon className="w-5 h-5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Content Grid */}
        {currentTab === 'analytics' ? (
          /* Full width for Analytics Dashboard */
          <AnalyticsDashboard onBack={() => setCurrentTab('history')} />
        ) : currentTab === 'patient-history' ? (
          /* Full width for Patient History Tracking */
          <PatientHistory onBack={() => setCurrentTab('history')} />
        ) : currentTab === 'history' ? (
          /* Full width for Case History */
          <div className="w-full">
            <CaseHistory />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Patient Form and Input */}
            <div className="lg:col-span-1 space-y-6">
              {currentStep === 1 ? (
                <PatientForm />
              ) : (
                <>
                  {/* Back to Patient Details */}
                  <button
                    onClick={() => setCurrentStep(1)}
                    className="w-full bg-gray-100 text-gray-700 font-medium py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors mb-4"
                  >
                    ← Edit Patient Details
                  </button>
                  {currentTab === 'voice' && <VoiceRecorder />}
                  {currentTab === 'text' && <TextInput />}
                </>
              )}
            </div>

            {/* Right Column - Analysis Display */}
            <div className="lg:col-span-2">
              <AnalysisDisplay />
            </div>
          </div>
        )}

        {/* Footer Info */}
        <div className="mt-8 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-sm text-yellow-800 text-center">
            <AlertCircle className="w-4 h-4 inline mr-2" />
            <strong>Medical Disclaimer:</strong> This AI system is designed to assist healthcare
            workers, not replace them. Always verify AI-generated recommendations with qualified
            medical professionals before making clinical decisions.
          </p>
        </div>
      </main>
    </div>
  );
}

export default App;
