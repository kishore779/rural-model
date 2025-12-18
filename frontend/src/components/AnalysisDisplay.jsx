import React, { useState } from 'react';
import { FileText, Languages, Activity, AlertCircle, User, Heart, Weight, Loader } from 'lucide-react';
import useStore from '../store/useStore';
import { translateText } from '../services/api';

const AnalysisDisplay = () => {
  const { transcription, analysis, soapNote, patient, currentStep } = useStore();
  const [translatedSoapNote, setTranslatedSoapNote] = useState('');
  const [translatedAnalysis, setTranslatedAnalysis] = useState(null);
  const [translating, setTranslating] = useState(false);
  const [translatingAnalysis, setTranslatingAnalysis] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('ta');
  const [selectedAnalysisLanguage, setSelectedAnalysisLanguage] = useState('ta');
  const [showTranslation, setShowTranslation] = useState(false);
  const [showAnalysisTranslation, setShowAnalysisTranslation] = useState(false);

  const handleTranslateSoapNote = async () => {
    if (!soapNote) return;
    
    setTranslating(true);
    try {
      const result = await translateText(soapNote, 'en', selectedLanguage);
      setTranslatedSoapNote(result.translated_text);
      setShowTranslation(true);
    } catch (error) {
      console.error('Translation error:', error);
      alert('Translation failed. Please try again.');
    } finally {
      setTranslating(false);
    }
  };

  const handleTranslateAnalysis = async () => {
    if (!analysis) return;
    
    setTranslatingAnalysis(true);
    try {
      // Create a formatted text version of the analysis
      const analysisText = `
CHIEF COMPLAINT:
${analysis.chief_complaint || 'N/A'}

SEVERITY: ${analysis.severity || 'N/A'}

DIFFERENTIAL DIAGNOSIS:
${Array.isArray(analysis.differential_diagnosis) 
  ? analysis.differential_diagnosis.map((d, i) => `${i + 1}. ${d}`).join('\n')
  : analysis.differential_diagnosis || 'N/A'}

RED FLAGS:
${Array.isArray(analysis.red_flags)
  ? analysis.red_flags.map((f, i) => `${i + 1}. ${f}`).join('\n')
  : analysis.red_flags || 'None'}

TRIAGE DECISION:
${analysis.triage_decision || 'N/A'}

IMMEDIATE ACTIONS:
${Array.isArray(analysis.immediate_actions)
  ? analysis.immediate_actions.map((a, i) => `${i + 1}. ${a}`).join('\n')
  : analysis.immediate_actions || 'N/A'}

QUESTIONS TO ASK:
${Array.isArray(analysis.questions_to_ask)
  ? analysis.questions_to_ask.map((q, i) => `${i + 1}. ${q}`).join('\n')
  : analysis.questions_to_ask || 'N/A'}

TREATMENT PLAN:
${analysis.treatment_plan || 'N/A'}

WHEN TO REFER:
${Array.isArray(analysis.when_to_refer)
  ? analysis.when_to_refer.map((w, i) => `${i + 1}. ${w}`).join('\n')
  : analysis.when_to_refer || 'N/A'}
      `.trim();

      const result = await translateText(analysisText, 'en', selectedAnalysisLanguage);
      setTranslatedAnalysis(result.translated_text);
      setShowAnalysisTranslation(true);
    } catch (error) {
      console.error('Translation error:', error);
      alert('Translation failed. Please try again.');
    } finally {
      setTranslatingAnalysis(false);
    }
  };

  // Show patient summary if step 2 or if there's analysis
  const showPatientSummary = currentStep === 2 || transcription.text || analysis || soapNote;

  if (!transcription.text && !analysis && !soapNote && currentStep === 1) {
    return (
      <div className="bg-white rounded-lg shadow-md p-8 text-center">
        <Activity className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-500 text-lg">No analysis yet</p>
        <p className="text-gray-400 text-sm mt-2">
          Fill patient details and record symptoms to get AI medical analysis
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Patient Summary Card */}
      {showPatientSummary && patient.name && (
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg shadow-md p-6 border border-blue-200">
          <div className="flex items-center gap-2 mb-4">
            <User className="w-5 h-5 text-blue-600" />
            <h3 className="text-xl font-bold text-gray-800">Patient Summary</h3>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            <div className="bg-white rounded-lg p-3">
              <span className="text-blue-700 font-medium text-xs block mb-1">Name</span>
              <span className="text-gray-900 font-semibold text-sm">{patient.name}</span>
            </div>
            <div className="bg-white rounded-lg p-3">
              <span className="text-blue-700 font-medium text-xs block mb-1">Age</span>
              <span className="text-gray-900 font-semibold text-sm">{patient.age} years</span>
            </div>
            <div className="bg-white rounded-lg p-3">
              <span className="text-blue-700 font-medium text-xs block mb-1">Gender</span>
              <span className="text-gray-900 font-semibold text-sm capitalize">{patient.gender}</span>
            </div>
            {patient.village && (
              <div className="bg-white rounded-lg p-3">
                <span className="text-blue-700 font-medium text-xs block mb-1">Location</span>
                <span className="text-gray-900 font-semibold text-sm">{patient.village}</span>
              </div>
            )}
          </div>

          {/* Vital Signs */}
          {(patient.bp || patient.weight || patient.spo2) && (
            <div className="border-t border-blue-200 pt-3">
              <h4 className="text-sm font-semibold text-blue-800 mb-2">Vital Signs</h4>
              <div className="grid grid-cols-3 gap-3">
                {patient.bp && (
                  <div className="bg-white rounded-lg p-3 flex items-center gap-2">
                    <Heart className="w-4 h-4 text-red-500" />
                    <div>
                      <span className="text-red-600 font-medium text-xs block">BP</span>
                      <span className="text-gray-900 font-semibold text-sm">{patient.bp}</span>
                    </div>
                  </div>
                )}
                {patient.weight && (
                  <div className="bg-white rounded-lg p-3 flex items-center gap-2">
                    <Weight className="w-4 h-4 text-green-500" />
                    <div>
                      <span className="text-green-600 font-medium text-xs block">Weight</span>
                      <span className="text-gray-900 font-semibold text-sm">{patient.weight} kg</span>
                    </div>
                  </div>
                )}
                {patient.spo2 && (
                  <div className="bg-white rounded-lg p-3 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-blue-500" />
                    <div>
                      <span className="text-blue-600 font-medium text-xs block">SpO2</span>
                      <span className="text-gray-900 font-semibold text-sm">{patient.spo2}%</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
      
      {/* Transcription */}
      {transcription.text && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center gap-2 mb-4">
            <FileText className="w-5 h-5 text-blue-600" />
            <h3 className="text-xl font-bold text-gray-800">Transcription</h3>
            {transcription.language && (
              <span className="ml-auto px-3 py-1 bg-blue-100 text-blue-800 text-sm font-medium rounded-full">
                {transcription.language.toUpperCase()}
              </span>
            )}
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-gray-800 leading-relaxed whitespace-pre-wrap">
              {transcription.text}
            </p>
          </div>
        </div>
      )}

      {/* Translation (if available) */}
      {analysis?.english_text && transcription.language !== 'en' && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center gap-2 mb-4">
            <Languages className="w-5 h-5 text-purple-600" />
            <h3 className="text-xl font-bold text-gray-800">English Translation</h3>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-gray-800 leading-relaxed">
              {analysis.english_text}
            </p>
          </div>
        </div>
      )}

      {/* SOAP Note */}
      {soapNote && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-green-600" />
              <h3 className="text-xl font-bold text-gray-800">Medical Report</h3>
            </div>
            
            {/* Translation Controls */}
            <div className="flex items-center gap-3">
              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="ta">தமிழ் (Tamil)</option>
                <option value="hi">हिन्दी (Hindi)</option>
                <option value="te">తెలుగు (Telugu)</option>
                <option value="kn">ಕನ್ನಡ (Kannada)</option>
                <option value="ml">മലയാളം (Malayalam)</option>
                <option value="bn">বাংলা (Bengali)</option>
                <option value="gu">ગુજરાતી (Gujarati)</option>
                <option value="mr">मराठी (Marathi)</option>
                <option value="pa">ਪੰਜਾਬੀ (Punjabi)</option>
              </select>
              
              <button
                onClick={handleTranslateSoapNote}
                disabled={translating}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-blue-600 text-white font-medium rounded-lg hover:from-purple-600 hover:to-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
              >
                {translating ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" />
                    Translating...
                  </>
                ) : (
                  <>
                    <Languages className="w-4 h-4" />
                    Translate Report
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Original English SOAP Note */}
          <div className="mb-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm font-semibold text-gray-600">Original (English):</span>
            </div>
            <div className="bg-gray-50 rounded-lg p-4 border-l-4 border-green-500">
              <pre className="text-gray-800 leading-relaxed whitespace-pre-wrap font-sans text-sm">
                {soapNote}
              </pre>
            </div>
          </div>

          {/* Translated SOAP Note */}
          {showTranslation && translatedSoapNote && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Languages className="w-4 h-4 text-purple-600" />
                <span className="text-sm font-semibold text-purple-600">
                  Translated ({selectedLanguage.toUpperCase()}):
                </span>
              </div>
              <div className="bg-purple-50 rounded-lg p-4 border-l-4 border-purple-500">
                <pre className="text-gray-800 leading-relaxed whitespace-pre-wrap font-sans text-sm">
                  {translatedSoapNote}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}

      {/* AI Analysis */}
      {analysis && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-orange-600" />
              <h3 className="text-xl font-bold text-gray-800">AI Medical Analysis</h3>
            </div>
            
            {/* Translation Controls for Analysis */}
            <div className="flex items-center gap-3">
              <select
                value={selectedAnalysisLanguage}
                onChange={(e) => setSelectedAnalysisLanguage(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="ta">தமிழ் (Tamil)</option>
                <option value="hi">हिन्दी (Hindi)</option>
                <option value="te">తెలుగు (Telugu)</option>
                <option value="kn">ಕನ್ನಡ (Kannada)</option>
                <option value="ml">മലയാളം (Malayalam)</option>
                <option value="bn">বাংলা (Bengali)</option>
                <option value="gu">ગુજરાતી (Gujarati)</option>
                <option value="mr">मराठी (Marathi)</option>
                <option value="pa">ਪੰਜਾਬੀ (Punjabi)</option>
              </select>
              
              <button
                onClick={handleTranslateAnalysis}
                disabled={translatingAnalysis}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-orange-500 to-red-600 text-white font-medium rounded-lg hover:from-orange-600 hover:to-red-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
              >
                {translatingAnalysis ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" />
                    Translating...
                  </>
                ) : (
                  <>
                    <Languages className="w-4 h-4" />
                    Translate Analysis
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Original English Analysis */}
          <div className="mb-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-sm font-semibold text-gray-600">Original (English):</span>
            </div>
            <div className="space-y-4">
            {/* Chief Complaint */}
            {analysis.chief_complaint && (
              <div>
                <h4 className="font-semibold text-gray-700 mb-2">Chief Complaint:</h4>
                <p className="text-gray-800 bg-blue-50 p-3 rounded-lg">{analysis.chief_complaint}</p>
              </div>
            )}

            {/* Transcription */}
            {analysis.transcription && (
              <div>
                <h4 className="font-semibold text-gray-700 mb-2">Patient Description:</h4>
                <p className="text-gray-700 bg-gray-50 p-3 rounded-lg">{analysis.transcription}</p>
              </div>
            )}

            {/* Severity */}
            {analysis.severity && (
              <div>
                <h4 className="font-semibold text-gray-700 mb-2">Severity Level:</h4>
                <span className={`inline-block px-4 py-2 rounded-full font-semibold text-white ${
                  analysis.severity === 'CRITICAL' ? 'bg-red-600' :
                  analysis.severity === 'HIGH' ? 'bg-orange-600' :
                  analysis.severity === 'MODERATE' ? 'bg-yellow-600' :
                  'bg-green-600'
                }`}>
                  {analysis.severity}
                </span>
              </div>
            )}

            {/* Red Flags */}
            {analysis.red_flags && analysis.red_flags.length > 0 && (
              <div className="bg-red-50 border-l-4 border-red-600 p-4 rounded">
                <h4 className="font-semibold text-red-800 mb-2 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5" />
                  ⚠️ RED FLAGS - Immediate Attention Required:
                </h4>
                <ul className="list-disc list-inside text-red-700 space-y-1">
                  {analysis.red_flags.map((flag, idx) => (
                    <li key={idx}>{flag}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Differential Diagnosis */}
            {analysis.differential_diagnosis && (
              <div>
                <h4 className="font-semibold text-gray-700 mb-2">Differential Diagnosis:</h4>
                <ul className="list-decimal list-inside text-gray-700 space-y-2 bg-purple-50 p-4 rounded-lg">
                  {Array.isArray(analysis.differential_diagnosis) ? (
                    analysis.differential_diagnosis.map((diagnosis, idx) => (
                      <li key={idx} className="ml-2">{diagnosis}</li>
                    ))
                  ) : (
                    <li>{analysis.differential_diagnosis}</li>
                  )}
                </ul>
              </div>
            )}

            {/* Triage Decision */}
            {analysis.triage_decision && (
              <div>
                <h4 className="font-semibold text-gray-700 mb-2">Triage Decision:</h4>
                <div className={`p-4 rounded-lg font-semibold ${
                  analysis.triage_decision.includes('EMERGENCY') ? 'bg-red-100 text-red-800' :
                  analysis.triage_decision.includes('REFER') ? 'bg-orange-100 text-orange-800' :
                  'bg-green-100 text-green-800'
                }`}>
                  {analysis.triage_decision}
                </div>
              </div>
            )}

            {/* Immediate Actions */}
            {analysis.immediate_actions && analysis.immediate_actions.length > 0 && (
              <div>
                <h4 className="font-semibold text-gray-700 mb-2">Immediate Actions:</h4>
                <ol className="list-decimal list-inside text-gray-700 space-y-2 bg-green-50 p-4 rounded-lg">
                  {analysis.immediate_actions.map((action, idx) => (
                    <li key={idx} className="ml-2">{action}</li>
                  ))}
                </ol>
              </div>
            )}

            {/* Questions to Ask */}
            {analysis.questions_to_ask && analysis.questions_to_ask.length > 0 && (
              <div>
                <h4 className="font-semibold text-gray-700 mb-2">Questions to Ask Patient:</h4>
                <ul className="list-disc list-inside text-gray-700 space-y-2 bg-blue-50 p-4 rounded-lg">
                  {analysis.questions_to_ask.map((question, idx) => (
                    <li key={idx} className="ml-2">{question}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Treatment Plan */}
            {analysis.treatment_plan && (
              <div>
                <h4 className="font-semibold text-gray-700 mb-2">Treatment Plan:</h4>
                <p className="text-gray-700 bg-green-50 p-4 rounded-lg leading-relaxed">
                  {analysis.treatment_plan}
                </p>
              </div>
            )}

            {/* When to Refer */}
            {analysis.when_to_refer && (
              <div>
                <h4 className="font-semibold text-gray-700 mb-2">When to Refer to Higher Center:</h4>
                {Array.isArray(analysis.when_to_refer) ? (
                  <ul className="list-disc list-inside text-gray-700 space-y-2 bg-orange-50 p-4 rounded-lg">
                    {analysis.when_to_refer.map((condition, idx) => (
                      <li key={idx} className="ml-2">{condition}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-gray-700 bg-orange-50 p-4 rounded-lg">{analysis.when_to_refer}</p>
                )}
              </div>
            )}

            {/* Legacy fields for backward compatibility */}
            {analysis.symptoms && (
              <div>
                <h4 className="font-semibold text-gray-700 mb-2">Symptoms:</h4>
                <ul className="list-disc list-inside text-gray-600 space-y-1">
                  {Array.isArray(analysis.symptoms) ? (
                    analysis.symptoms.map((symptom, idx) => (
                      <li key={idx}>{symptom}</li>
                    ))
                  ) : (
                    <li>{analysis.symptoms}</li>
                  )}
                </ul>
              </div>
            )}

            {analysis.possible_conditions && (
              <div>
                <h4 className="font-semibold text-gray-700 mb-2">
                  Possible Conditions:
                </h4>
                <ul className="list-disc list-inside text-gray-600 space-y-1">
                  {Array.isArray(analysis.possible_conditions) ? (
                    analysis.possible_conditions.map((condition, idx) => (
                      <li key={idx}>{condition}</li>
                    ))
                  ) : (
                    <li>{analysis.possible_conditions}</li>
                  )}
                </ul>
              </div>
            )}

            {analysis.recommendations && (
              <div>
                <h4 className="font-semibold text-gray-700 mb-2">Recommendations:</h4>
                <ul className="list-disc list-inside text-gray-600 space-y-1">
                  {Array.isArray(analysis.recommendations) ? (
                    analysis.recommendations.map((rec, idx) => (
                      <li key={idx}>{rec}</li>
                    ))
                  ) : (
                    <li>{analysis.recommendations}</li>
                  )}
                </ul>
              </div>
            )}
          </div>
          </div>

          {/* Translated Analysis */}
          {showAnalysisTranslation && translatedAnalysis && (
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-3">
                <Languages className="w-5 h-5 text-orange-600" />
                <span className="text-sm font-semibold text-orange-600">
                  Translated Analysis ({selectedAnalysisLanguage.toUpperCase()}):
                </span>
              </div>
              <div className="bg-orange-50 rounded-lg p-4 border-l-4 border-orange-500">
                <pre className="text-gray-800 leading-relaxed whitespace-pre-wrap font-sans text-sm">
                  {translatedAnalysis}
                </pre>
              </div>
            </div>
          )}

          <div className="mt-6 p-4 bg-yellow-50 border-l-4 border-yellow-500 rounded">
            <p className="text-yellow-800 text-sm font-medium">
              ⚠️ <strong>Disclaimer:</strong> This is an AI-generated analysis and should not
              replace professional medical diagnosis. Always consult with a qualified healthcare
              provider.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnalysisDisplay;
