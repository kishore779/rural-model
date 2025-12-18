import React, { useState, useEffect } from 'react';
import { 
  User, Calendar, TrendingUp, Activity, Heart, 
  Scale, Droplet, Clock, FileText, AlertCircle,
  ChevronDown, ChevronUp, Search, ArrowLeft
} from 'lucide-react';
import { getPatientHistorySummary, getAllPatientNames } from '../services/api';

const PatientHistory = ({ onBack }) => {
  const [selectedPatient, setSelectedPatient] = useState('');
  const [patientNames, setPatientNames] = useState([]);
  const [historyData, setHistoryData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCase, setExpandedCase] = useState(null);

  useEffect(() => {
    loadPatientNames();
    
    // Check if a patient was selected from Case History
    const preselectedPatient = sessionStorage.getItem('selectedPatientName');
    if (preselectedPatient) {
      loadPatientHistory(preselectedPatient);
      sessionStorage.removeItem('selectedPatientName');
    }
  }, []);

  const loadPatientNames = async () => {
    try {
      const response = await getAllPatientNames();
      setPatientNames(response.names || []);
    } catch (error) {
      console.error('Error loading patient names:', error);
    }
  };

  const loadPatientHistory = async (patientName) => {
    if (!patientName) return;
    
    setLoading(true);
    try {
      const data = await getPatientHistorySummary(patientName);
      setHistoryData(data);
      setSelectedPatient(patientName);
    } catch (error) {
      console.error('Error loading patient history:', error);
      alert('Failed to load patient history');
    } finally {
      setLoading(false);
    }
  };

  const filteredPatients = patientNames.filter(name =>
    name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getSeverityColor = (severity) => {
    const colors = {
      high: 'text-red-600 bg-red-100',
      medium: 'text-yellow-600 bg-yellow-100',
      low: 'text-green-600 bg-green-100'
    };
    return colors[severity?.toLowerCase()] || 'text-gray-600 bg-gray-100';
  };

  const getVitalTrend = (vitalHistory, vitalKey) => {
    if (!vitalHistory || vitalHistory.length < 2) return null;
    
    const values = vitalHistory
      .map(v => {
        if (vitalKey === 'bp') {
          const match = v.bp?.match(/(\d+)\/(\d+)/);
          return match ? parseInt(match[1]) : null;
        }
        return v[vitalKey];
      })
      .filter(v => v !== null && v !== undefined);
    
    if (values.length < 2) return null;
    
    const latest = values[values.length - 1];
    const previous = values[values.length - 2];
    const change = latest - previous;
    
    return {
      value: latest,
      change,
      increasing: change > 0
    };
  };

  const renderVitalsTrends = () => {
    if (!historyData?.vitals_history || historyData.vitals_history.length === 0) {
      return (
        <div className="text-center text-gray-500 py-8">
          <Activity className="w-12 h-12 mx-auto mb-2 text-gray-400" />
          <p>No vital signs data available</p>
        </div>
      );
    }

    const bpTrend = getVitalTrend(historyData.vitals_history, 'bp');
    const weightTrend = getVitalTrend(historyData.vitals_history, 'weight');
    const spo2Trend = getVitalTrend(historyData.vitals_history, 'spo2');

    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Blood Pressure */}
        <div className="bg-gradient-to-br from-red-50 to-pink-50 p-4 rounded-lg border border-red-200">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Heart className="w-5 h-5 text-red-600" />
              <span className="font-semibold text-gray-700">Blood Pressure</span>
            </div>
            {bpTrend && (
              <span className={`flex items-center text-sm ${bpTrend.increasing ? 'text-red-600' : 'text-green-600'}`}>
                <TrendingUp className={`w-4 h-4 ${!bpTrend.increasing && 'rotate-180'}`} />
                {Math.abs(bpTrend.change).toFixed(0)} mmHg
              </span>
            )}
          </div>
          <div className="space-y-1">
            {historyData.vitals_history.slice(-5).reverse().map((vital, idx) => (
              vital.bp && (
                <div key={idx} className="flex justify-between text-sm">
                  <span className="text-gray-600">{new Date(vital.date).toLocaleDateString()}</span>
                  <span className="font-semibold text-gray-800">{vital.bp}</span>
                </div>
              )
            ))}
          </div>
        </div>

        {/* Weight */}
        <div className="bg-gradient-to-br from-blue-50 to-cyan-50 p-4 rounded-lg border border-blue-200">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Scale className="w-5 h-5 text-blue-600" />
              <span className="font-semibold text-gray-700">Weight</span>
            </div>
            {weightTrend && (
              <span className={`flex items-center text-sm ${weightTrend.increasing ? 'text-orange-600' : 'text-green-600'}`}>
                <TrendingUp className={`w-4 h-4 ${!weightTrend.increasing && 'rotate-180'}`} />
                {Math.abs(weightTrend.change).toFixed(1)} kg
              </span>
            )}
          </div>
          <div className="space-y-1">
            {historyData.vitals_history.slice(-5).reverse().map((vital, idx) => (
              vital.weight && (
                <div key={idx} className="flex justify-between text-sm">
                  <span className="text-gray-600">{new Date(vital.date).toLocaleDateString()}</span>
                  <span className="font-semibold text-gray-800">{vital.weight} kg</span>
                </div>
              )
            ))}
          </div>
        </div>

        {/* SpO2 */}
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-4 rounded-lg border border-green-200">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Droplet className="w-5 h-5 text-green-600" />
              <span className="font-semibold text-gray-700">SpO2</span>
            </div>
            {spo2Trend && (
              <span className={`flex items-center text-sm ${spo2Trend.increasing ? 'text-green-600' : 'text-red-600'}`}>
                <TrendingUp className={`w-4 h-4 ${!spo2Trend.increasing && 'rotate-180'}`} />
                {Math.abs(spo2Trend.change).toFixed(0)}%
              </span>
            )}
          </div>
          <div className="space-y-1">
            {historyData.vitals_history.slice(-5).reverse().map((vital, idx) => (
              vital.spo2 && (
                <div key={idx} className="flex justify-between text-sm">
                  <span className="text-gray-600">{new Date(vital.date).toLocaleDateString()}</span>
                  <span className="font-semibold text-gray-800">{vital.spo2}%</span>
                </div>
              )
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderVisitTimeline = () => {
    if (!historyData?.cases || historyData.cases.length === 0) {
      return (
        <div className="text-center text-gray-500 py-8">
          <FileText className="w-12 h-12 mx-auto mb-2 text-gray-400" />
          <p>No visit history available</p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {historyData.cases.map((visit, index) => {
          const isExpanded = expandedCase === visit.id;
          const isLatest = index === historyData.cases.length - 1;
          
          let analysisData = null;
          if (visit.analysis) {
            try {
              analysisData = typeof visit.analysis === 'string' 
                ? JSON.parse(visit.analysis) 
                : visit.analysis;
            } catch (e) {
              console.error('Error parsing analysis:', e);
            }
          }

          return (
            <div 
              key={visit.id}
              className={`border rounded-lg p-4 ${isLatest ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-white'}`}
            >
              <div 
                className="flex items-center justify-between cursor-pointer"
                onClick={() => setExpandedCase(isExpanded ? null : visit.id)}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    isLatest ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-600'
                  }`}>
                    {historyData.cases.length - index}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-gray-500" />
                      <span className="font-semibold text-gray-800">
                        {new Date(visit.timestamp).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </span>
                      {isLatest && (
                        <span className="text-xs bg-blue-500 text-white px-2 py-1 rounded-full">
                          Latest Visit
                        </span>
                      )}
                    </div>
                    {visit.chief_complaint && (
                      <p className="text-sm text-gray-600 mt-1">
                        <strong>Chief Complaint:</strong> {visit.chief_complaint}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {visit.severity && (
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getSeverityColor(visit.severity)}`}>
                      {visit.severity?.toUpperCase()}
                    </span>
                  )}
                  {isExpanded ? (
                    <ChevronUp className="w-5 h-5 text-gray-500" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-500" />
                  )}
                </div>
              </div>

              {isExpanded && (
                <div className="mt-4 pt-4 border-t space-y-4">
                  {/* Vital Signs */}
                  <div>
                    <h4 className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
                      <Activity className="w-4 h-4" />
                      Vital Signs
                    </h4>
                    <div className="grid grid-cols-3 gap-3">
                      {visit.bp && (
                        <div className="bg-red-50 p-3 rounded-lg border border-red-200">
                          <div className="flex items-center gap-2 mb-1">
                            <Heart className="w-4 h-4 text-red-600" />
                            <span className="text-xs text-gray-600">BP</span>
                          </div>
                          <p className="font-semibold text-gray-800">{visit.bp}</p>
                        </div>
                      )}
                      {visit.weight && (
                        <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                          <div className="flex items-center gap-2 mb-1">
                            <Scale className="w-4 h-4 text-blue-600" />
                            <span className="text-xs text-gray-600">Weight</span>
                          </div>
                          <p className="font-semibold text-gray-800">{visit.weight} kg</p>
                        </div>
                      )}
                      {visit.spo2 && (
                        <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                          <div className="flex items-center gap-2 mb-1">
                            <Droplet className="w-4 h-4 text-green-600" />
                            <span className="text-xs text-gray-600">SpO2</span>
                          </div>
                          <p className="font-semibold text-gray-800">{visit.spo2}%</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Symptoms */}
                  {visit.original_text && (
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        Reported Symptoms
                      </h4>
                      <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-lg border border-gray-200">
                        {visit.original_text}
                      </p>
                    </div>
                  )}

                  {/* SOAP Note */}
                  {visit.soap_note && (
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        SOAP Note
                      </h4>
                      <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                        <pre className="text-sm text-gray-800 whitespace-pre-wrap font-sans">
                          {visit.soap_note}
                        </pre>
                      </div>
                    </div>
                  )}

                  {/* Medical Analysis */}
                  {analysisData && (
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4" />
                        AI Medical Analysis
                      </h4>
                      <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200 space-y-3 text-sm">
                        {analysisData.chief_complaint && (
                          <div>
                            <p className="font-semibold text-gray-700">Chief Complaint:</p>
                            <p className="text-gray-800 mt-1">{analysisData.chief_complaint}</p>
                          </div>
                        )}
                        {analysisData.symptoms && (
                          <div>
                            <p className="font-semibold text-gray-700">Symptoms:</p>
                            <p className="text-gray-800 mt-1">{analysisData.symptoms}</p>
                          </div>
                        )}
                        {analysisData.assessment && (
                          <div>
                            <p className="font-semibold text-gray-700">Assessment:</p>
                            <p className="text-gray-800 mt-1">{analysisData.assessment}</p>
                          </div>
                        )}
                        {analysisData.diagnosis && (
                          <div>
                            <p className="font-semibold text-gray-700">Possible Diagnosis:</p>
                            <p className="text-gray-800 mt-1">{analysisData.diagnosis}</p>
                          </div>
                        )}
                        {analysisData.differential_diagnosis && (
                          <div>
                            <p className="font-semibold text-gray-700">Differential Diagnosis:</p>
                            <p className="text-gray-800 mt-1">{analysisData.differential_diagnosis}</p>
                          </div>
                        )}
                        {analysisData.recommendations && (
                          <div>
                            <p className="font-semibold text-gray-700">Recommendations:</p>
                            <p className="text-gray-800 mt-1">{analysisData.recommendations}</p>
                          </div>
                        )}
                        {analysisData.urgency && (
                          <div>
                            <p className="font-semibold text-gray-700">Urgency Level:</p>
                            <p className="text-gray-800 mt-1">{analysisData.urgency}</p>
                          </div>
                        )}
                        {analysisData.red_flags && (
                          <div className="bg-red-100 p-3 rounded border border-red-300">
                            <p className="font-semibold text-red-800">⚠️ Red Flags:</p>
                            <p className="text-red-700 mt-1">{analysisData.red_flags}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4 font-semibold"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Dashboard
          </button>
          
          <div className="flex items-center gap-3 mb-4">
            <User className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-800">Patient History Tracking</h1>
          </div>
          
          {/* Patient Search */}
          <div className="relative">
            <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search patient by name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Patient List */}
          {searchQuery && (
            <div className="mt-4 max-h-40 overflow-y-auto bg-gray-50 border border-gray-200 rounded-lg">
              {filteredPatients.length > 0 ? (
                filteredPatients.map((name, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      loadPatientHistory(name);
                      setSearchQuery('');
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-blue-100 transition-colors border-b border-gray-200 last:border-b-0"
                  >
                    {name}
                  </button>
                ))
              ) : (
                <div className="px-4 py-3 text-gray-500 text-center">
                  No patients found
                </div>
              )}
            </div>
          )}
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading patient history...</p>
          </div>
        )}

        {/* Patient History Content */}
        {!loading && historyData && (
          <>
            {/* Patient Summary */}
            <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800">{historyData.patient_name}</h2>
                  <p className="text-gray-600 mt-1">Patient Medical History</p>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold text-blue-600">{historyData.total_visits}</div>
                  <div className="text-sm text-gray-600">Total Visits</div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-3 bg-green-50 p-4 rounded-lg border border-green-200">
                  <Calendar className="w-6 h-6 text-green-600" />
                  <div>
                    <div className="text-xs text-gray-600">First Visit</div>
                    <div className="font-semibold text-gray-800">
                      {new Date(historyData.first_visit).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <Calendar className="w-6 h-6 text-blue-600" />
                  <div>
                    <div className="text-xs text-gray-600">Last Visit</div>
                    <div className="font-semibold text-gray-800">
                      {new Date(historyData.last_visit).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Vitals Trends */}
            <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <TrendingUp className="w-6 h-6 text-blue-600" />
                Vital Signs Trends
              </h3>
              {renderVitalsTrends()}
            </div>

            {/* Visit Timeline */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Clock className="w-6 h-6 text-blue-600" />
                Visit Timeline
              </h3>
              {renderVisitTimeline()}
            </div>
          </>
        )}

        {/* Patient List - Show when no patient is selected */}
        {!loading && !historyData && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="text-center mb-6">
              <User className="w-12 h-12 mx-auto mb-3 text-blue-600" />
              <h3 className="text-2xl font-semibold text-gray-800 mb-2">
                Select a Patient
              </h3>
              <p className="text-gray-600">
                Click on any patient below to view their complete medical history
              </p>
            </div>

            {/* Patient Grid */}
            {patientNames.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[600px] overflow-y-auto">
                {patientNames.map((name, idx) => (
                  <button
                    key={idx}
                    onClick={() => loadPatientHistory(name)}
                    className="flex items-center gap-3 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 border-2 border-blue-200 hover:border-blue-400 rounded-lg transition-all transform hover:scale-105 text-left group"
                  >
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                      {name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-800 group-hover:text-blue-700 transition-colors truncate">
                        {name}
                      </p>
                      <p className="text-xs text-gray-500 group-hover:text-gray-700">
                        View History →
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p className="text-gray-500">No patients found in the system</p>
                <p className="text-sm text-gray-400 mt-1">
                  Patient records will appear here after their first visit
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientHistory;
