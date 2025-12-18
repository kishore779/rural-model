import React, { useEffect, useState } from 'react';
import { RefreshCw, User, Calendar, FileText, Download, TrendingUp } from 'lucide-react';
import useStore from '../store/useStore';
import { getAllCases, exportCase } from '../services/api';

const CaseHistory = () => {
  const { cases, setCases, selectedCase, setSelectedCase, setCurrentTab } = useStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleViewPatientHistory = (patientName, e) => {
    if (e) e.stopPropagation();
    // Switch to patient history tab and it will auto-search for this patient
    setCurrentTab('patient-history');
    // Store the patient name for the history component to use
    sessionStorage.setItem('selectedPatientName', patientName);
  };

  useEffect(() => {
    loadCases();
  }, []);

  const loadCases = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getAllCases();
      setCases(result.cases || []);
    } catch (err) {
      console.error('Error loading cases:', err);
      setError('Failed to load case history');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (caseId) => {
    try {
      const result = await exportCase(caseId);
      
      // Create a blob and download
      const blob = new Blob([result.report], { type: 'text/plain' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `case_${caseId}_report.txt`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export error:', err);
      alert('Failed to export case');
    }
  };

  if (loading && cases.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-8 text-center">
        <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-4" />
        <p className="text-gray-600">Loading cases...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-md p-8">
        <div className="text-center text-red-600">
          <p className="font-semibold mb-2">Error</p>
          <p className="text-sm">{error}</p>
          <button
            onClick={loadCases}
            className="mt-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (cases.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-8 text-center">
        <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-500 text-lg">No cases yet</p>
        <p className="text-gray-400 text-sm mt-2">
          Cases will appear here after analysis
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left Column - Cases List */}
      <div className="lg:col-span-1 bg-white rounded-lg shadow-md">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Case History</h2>
            <p className="text-sm text-gray-500 mt-1">Total: {cases.length} cases</p>
          </div>
          <button
            onClick={loadCases}
            disabled={loading}
            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Cases List */}
        <div className="divide-y divide-gray-200 max-h-[calc(100vh-300px)] overflow-y-auto">
        {cases.map((caseItem) => (
          <div
            key={caseItem.id}
            className={`p-6 hover:bg-gray-50 cursor-pointer transition-colors ${
              selectedCase?.id === caseItem.id ? 'bg-blue-50' : ''
            }`}
            onClick={() => setSelectedCase(caseItem)}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <User className="w-5 h-5 text-blue-600" />
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-bold text-gray-900 text-lg">
                      {(caseItem.patient_info?.name && caseItem.patient_info.name.trim()) || 'Anonymous Patient'}
                    </span>
                    {caseItem.patient_info?.age && (
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 font-semibold text-sm rounded-full">
                        {caseItem.patient_info.age} years old
                      </span>
                    )}
                    <span className="px-2 py-1 bg-gray-200 text-gray-700 text-xs font-medium rounded">
                      Case #{caseItem.id}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
                  {caseItem.patient_info?.gender && (
                    <span className="capitalize">{caseItem.patient_info.gender}</span>
                  )}
                  {caseItem.patient_info?.village && (
                    <span>📍 {caseItem.patient_info.village}</span>
                  )}
                </div>

                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <Calendar className="w-4 h-4" />
                  <span>
                    {new Date(caseItem.timestamp).toLocaleString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                {/* Preview of symptoms/text */}
                {(caseItem.tamil_text || caseItem.english_text || caseItem.original_text) && (
                  <div className="mt-3 p-3 bg-gray-50 rounded text-sm text-gray-700">
                    <p className="line-clamp-2">
                      {caseItem.tamil_text ||
                        caseItem.english_text ||
                        caseItem.original_text}
                    </p>
                  </div>
                )}
              </div>

              <div className="ml-4 flex gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleViewPatientHistory(caseItem.patient_info?.name, e);
                  }}
                  className="p-2 text-purple-400 hover:text-purple-600 hover:bg-purple-50 rounded transition-colors"
                  title="View patient history"
                  disabled={!caseItem.patient_info?.name}
                >
                  <TrendingUp className="w-5 h-5" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleExport(caseItem.id);
                  }}
                  className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                  title="Export case"
                >
                  <Download className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>

      {/* Right Column - Case Details */}
      <div className="lg:col-span-2 bg-white rounded-lg shadow-md p-6">
        {selectedCase ? (
          <>
            <div className="border-b border-gray-200 pb-4 mb-6">
              <h3 className="text-3xl font-bold text-gray-900 mb-1">
                {(selectedCase.patient_info?.name && selectedCase.patient_info.name.trim()) || 'Anonymous Patient'}
              </h3>
              <p className="text-sm text-gray-500">Case #{selectedCase.id}</p>
            </div>
            
            {/* Patient Info */}
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-5 mb-6 border border-blue-200">
              <h4 className="font-semibold text-blue-900 mb-4 text-lg flex items-center gap-2">
                <User className="w-5 h-5" />
                Patient Information
              </h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white rounded-lg p-3">
                  <span className="text-blue-700 font-medium text-sm block mb-1">Full Name</span>
                  <span className="text-gray-900 font-semibold">
                    {(selectedCase.patient_info?.name && selectedCase.patient_info.name.trim()) || 'Not provided'}
                  </span>
                </div>
                <div className="bg-white rounded-lg p-3">
                  <span className="text-blue-700 font-medium text-sm block mb-1">Age</span>
                  <span className="text-gray-900 font-semibold">
                    {selectedCase.patient_info?.age ? `${selectedCase.patient_info.age} years` : 'Not provided'}
                  </span>
                </div>
                <div className="bg-white rounded-lg p-3">
                  <span className="text-blue-700 font-medium text-sm block mb-1">Gender</span>
                  <span className="text-gray-900 font-semibold capitalize">
                    {selectedCase.patient_info?.gender || 'Not provided'}
                  </span>
                </div>
                <div className="bg-white rounded-lg p-3">
                  <span className="text-blue-700 font-medium text-sm block mb-1">Location</span>
                  <span className="text-gray-900 font-semibold">
                    {selectedCase.patient_info?.village || 'Not provided'}
                  </span>
                </div>
              </div>

              {/* Vital Signs */}
              {(selectedCase.patient_info?.bp || selectedCase.patient_info?.weight || selectedCase.patient_info?.spo2) && (
                <div className="mt-4 pt-4 border-t border-blue-200">
                  <h5 className="text-blue-800 font-semibold mb-3 text-sm">Vital Signs</h5>
                  <div className="grid grid-cols-3 gap-3">
                    {selectedCase.patient_info?.bp && (
                      <div className="bg-white rounded-lg p-3">
                        <span className="text-red-600 font-medium text-xs block mb-1">Blood Pressure</span>
                        <span className="text-gray-900 font-semibold text-lg">{selectedCase.patient_info.bp}</span>
                      </div>
                    )}
                    {selectedCase.patient_info?.weight && (
                      <div className="bg-white rounded-lg p-3">
                        <span className="text-green-600 font-medium text-xs block mb-1">Weight</span>
                        <span className="text-gray-900 font-semibold text-lg">{selectedCase.patient_info.weight} kg</span>
                      </div>
                    )}
                    {selectedCase.patient_info?.spo2 && (
                      <div className="bg-white rounded-lg p-3">
                        <span className="text-blue-600 font-medium text-xs block mb-1">SpO2</span>
                        <span className="text-gray-900 font-semibold text-lg">{selectedCase.patient_info.spo2}%</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-3 text-sm">
                <span className="text-blue-700 font-medium">Date:</span>
                <span className="ml-2 text-blue-900">
                  {new Date(selectedCase.timestamp).toLocaleString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            </div>

            {/* Original Text */}
            {(selectedCase.tamil_text || selectedCase.english_text || selectedCase.original_text) && (
              <div className="mb-6">
                <h4 className="font-semibold text-gray-700 mb-3">Patient Symptoms:</h4>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-gray-800 leading-relaxed">
                    {selectedCase.tamil_text || selectedCase.english_text || selectedCase.original_text}
                  </p>
                </div>
              </div>
            )}

            {/* SOAP Note */}
            {selectedCase.soap_note && (
              <div className="mb-6">
                <h4 className="font-semibold text-gray-700 mb-3">Medical Report:</h4>
                <div className="bg-green-50 rounded-lg p-4 border-l-4 border-green-500">
                  <pre className="text-sm text-gray-800 whitespace-pre-wrap font-sans leading-relaxed">
                    {selectedCase.soap_note}
                  </pre>
                </div>
              </div>
            )}

            {/* Export Button */}
            <div className="flex justify-end">
              <button
                onClick={() => handleExport(selectedCase.id)}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-md"
              >
                <Download className="w-5 h-5" />
                Export Full Report
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full min-h-[400px] text-center">
            <FileText className="w-16 h-16 text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold text-gray-800 mb-2">
              No Case Selected
            </h3>
            <p className="text-gray-500 text-sm">
              Click on a case from the list to view its details
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default CaseHistory;
