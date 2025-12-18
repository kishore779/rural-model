import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, AlertTriangle, Users, Activity, 
  MapPin, Calendar, BarChart3, PieChart,
  Filter, Download, RefreshCw, ArrowLeft
} from 'lucide-react';
import { getAllCases } from '../services/api';

const AnalyticsDashboard = ({ onBack }) => {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('7'); // days
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    loadAnalytics();
  }, [dateRange]);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const response = await getAllCases();
      const allCases = response.cases || [];
      
      console.log('Total cases loaded:', allCases.length);
      
      // Filter by date range
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - parseInt(dateRange));
      
      const filteredCases = allCases.filter(c => {
        const caseDate = new Date(c.timestamp || c.created_at);
        return caseDate >= cutoffDate;
      });
      
      console.log('Filtered cases:', filteredCases.length);
      
      setCases(filteredCases);
      const stats = analyzeData(filteredCases);
      console.log('Analytics stats:', stats);
      setAnalytics(stats);
    } catch (error) {
      console.error('Error loading analytics:', error);
      // Set empty analytics on error
      setAnalytics({
        totalCases: 0,
        symptoms: [],
        diseases: [],
        locations: [],
        severity: { high: 0, medium: 0, low: 0 },
        dailyTrend: {},
        ageDistribution: { '0-18': 0, '19-40': 0, '41-60': 0, '60+': 0 },
        outbreakAlerts: []
      });
    } finally {
      setLoading(false);
    }
  };

  const analyzeData = (casesData) => {
    // Common symptoms detection dictionary (defined at top level)
    const symptoms = {
      'fever': ['fever', 'காய்ச்சல்', 'temperature', 'hot'],
      'cough': ['cough', 'இருமல்', 'coughing'],
      'cold': ['cold', 'சளி', 'runny nose'],
      'headache': ['headache', 'தலைவலி', 'head pain'],
      'stomach pain': ['stomach', 'வயிற்று', 'abdominal', 'belly'],
      'vomiting': ['vomit', 'வாந்தி', 'nausea'],
      'diarrhea': ['diarrhea', 'வயிற்றுப்போக்கு', 'loose motion'],
      'body pain': ['body pain', 'body ache', 'உடல் வலி'],
      'breathing difficulty': ['breath', 'மூச்சு', 'breathing'],
      'chest pain': ['chest', 'நெஞ்சு'],
    };
    
    // Extract symptoms and diseases from cases
    const symptomMap = {};
    const diseaseMap = {};
    const locationMap = {};
    const severityMap = { high: 0, medium: 0, low: 0 };
    const dailyCount = {};
    const ageGroups = { '0-18': 0, '19-40': 0, '41-60': 0, '60+': 0 };
    
    casesData.forEach(caseItem => {
      // Count symptoms
      const text = (caseItem.original_text || caseItem.english_text || caseItem.tamil_text || '').toLowerCase();
      
      Object.entries(symptoms).forEach(([symptom, keywords]) => {
        if (keywords.some(keyword => text.includes(keyword))) {
          symptomMap[symptom] = (symptomMap[symptom] || 0) + 1;
        }
      });
      
      // Extract possible diseases from multiple sources
      const soapNote = (caseItem.soap_note || '').toLowerCase();
      const analysisText = caseItem.analysis ? 
        (typeof caseItem.analysis === 'string' ? caseItem.analysis : JSON.stringify(caseItem.analysis)).toLowerCase() 
        : '';
      
      // Combine all available text for disease detection
      const combinedText = `${text} ${soapNote} ${analysisText}`;
      
      // Disease patterns - enhanced detection
      const diseases = {
        'viral fever': ['viral fever', 'viral infection', 'virus', 'viral illness'],
        'common cold': ['common cold', 'cold and cough', 'rhinitis', 'upper respiratory'],
        'flu/influenza': ['flu', 'influenza', 'h1n1', 'swine flu'],
        'gastroenteritis': ['gastro', 'stomach infection', 'food poisoning', 'gastroenteritis', 'stomach flu'],
        'respiratory infection': ['respiratory infection', 'lung infection', 'bronchitis', 'pneumonia', 'chest infection'],
        'urinary tract infection': ['uti', 'urinary tract', 'bladder infection', 'urinary infection'],
        'dengue fever': ['dengue', 'hemorrhagic fever'],
        'malaria': ['malaria', 'plasmodium'],
        'typhoid': ['typhoid', 'enteric fever', 'salmonella'],
        'tuberculosis': ['tuberculosis', 'tb', 'tubercle'],
        'covid-19': ['covid', 'corona', 'coronavirus', 'sars-cov'],
        'diarrheal disease': ['diarrhea', 'dysentery', 'loose motion', 'watery stool'],
        'hypertension': ['hypertension', 'high blood pressure', 'bp high'],
        'diabetes': ['diabetes', 'diabetic', 'blood sugar', 'hyperglycemia'],
        'asthma': ['asthma', 'bronchial asthma', 'reactive airway'],
        'allergic reaction': ['allergy', 'allergic', 'anaphylaxis', 'hypersensitivity'],
        'migraine': ['migraine', 'severe headache', 'hemicranial'],
        'dehydration': ['dehydration', 'dehydrated', 'fluid loss'],
        'anemia': ['anemia', 'anaemia', 'low hemoglobin', 'iron deficiency'],
        'acid reflux/gerd': ['acid reflux', 'gerd', 'heartburn', 'acidity'],
      };
      
      // Check for disease patterns
      let diseaseFound = false;
      Object.entries(diseases).forEach(([disease, keywords]) => {
        if (keywords.some(keyword => combinedText.includes(keyword))) {
          diseaseMap[disease] = (diseaseMap[disease] || 0) + 1;
          diseaseFound = true;
        }
      });
      
      // If no specific disease found, categorize by symptom pattern
      if (!diseaseFound) {
        // Categorize based on symptom combinations
        if (combinedText.includes('fever') && combinedText.includes('vomit')) {
          diseaseMap['gastroenteritis'] = (diseaseMap['gastroenteritis'] || 0) + 1;
        } else if (combinedText.includes('fever') && (combinedText.includes('cough') || combinedText.includes('cold'))) {
          diseaseMap['respiratory infection'] = (diseaseMap['respiratory infection'] || 0) + 1;
        } else if (combinedText.includes('fever') && combinedText.includes('diarrhea')) {
          diseaseMap['gastroenteritis'] = (diseaseMap['gastroenteritis'] || 0) + 1;
        } else if (combinedText.includes('fever')) {
          diseaseMap['viral fever'] = (diseaseMap['viral fever'] || 0) + 1;
        } else if (combinedText.includes('headache') && combinedText.includes('severe')) {
          diseaseMap['migraine'] = (diseaseMap['migraine'] || 0) + 1;
        } else if (combinedText.includes('stomach') || combinedText.includes('abdominal')) {
          diseaseMap['gastroenteritis'] = (diseaseMap['gastroenteritis'] || 0) + 1;
        } else if (combinedText.includes('chest') && combinedText.includes('pain')) {
          diseaseMap['respiratory infection'] = (diseaseMap['respiratory infection'] || 0) + 1;
        } else {
          // General category
          diseaseMap['general illness'] = (diseaseMap['general illness'] || 0) + 1;
        }
      }
      
      // Location tracking
      const location = caseItem.patient_info?.village || 
                      caseItem.patient_village || 
                      'Unknown';
      locationMap[location] = (locationMap[location] || 0) + 1;
      
      // Severity tracking
      const severity = (caseItem.severity || 'medium').toLowerCase();
      if (severityMap.hasOwnProperty(severity)) {
        severityMap[severity]++;
      }
      
      // Daily count
      const date = new Date(caseItem.timestamp || caseItem.created_at);
      const dateKey = date.toLocaleDateString();
      dailyCount[dateKey] = (dailyCount[dateKey] || 0) + 1;
      
      // Age groups
      const age = parseInt(caseItem.patient_info?.age || caseItem.patient_age || 0);
      if (age <= 18) ageGroups['0-18']++;
      else if (age <= 40) ageGroups['19-40']++;
      else if (age <= 60) ageGroups['41-60']++;
      else ageGroups['60+']++;
    });
    
    // Sort and get top items
    const topSymptoms = Object.entries(symptomMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
    
    const topDiseases = Object.entries(diseaseMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
    
    const topLocations = Object.entries(locationMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
    
    // Detect potential outbreaks (3+ cases of same symptom in same location)
    const outbreakAlerts = [];
    Object.entries(locationMap).forEach(([location, count]) => {
      if (count >= 3) {
        // Check what symptoms are common in this location
        const locationCases = casesData.filter(c => 
          (c.patient_info?.village || c.patient_village) === location
        );
        
        const locationSymptoms = {};
        locationCases.forEach(c => {
          const text = (c.original_text || c.english_text || '').toLowerCase();
          Object.entries(symptoms).forEach(([symptom, keywords]) => {
            if (keywords.some(keyword => text.includes(keyword))) {
              locationSymptoms[symptom] = (locationSymptoms[symptom] || 0) + 1;
            }
          });
        });
        
        Object.entries(locationSymptoms).forEach(([symptom, sympCount]) => {
          if (sympCount >= 3) {
            outbreakAlerts.push({
              location,
              symptom,
              count: sympCount,
              severity: sympCount >= 5 ? 'high' : sympCount >= 4 ? 'medium' : 'low'
            });
          }
        });
      }
    });
    
    return {
      totalCases: casesData.length,
      symptoms: topSymptoms,
      diseases: topDiseases,
      locations: topLocations,
      severity: severityMap,
      dailyTrend: dailyCount,
      ageDistribution: ageGroups,
      outbreakAlerts: outbreakAlerts.sort((a, b) => b.count - a.count)
    };
  };

  const getSeverityColor = (severity) => {
    const colors = {
      high: 'bg-red-100 text-red-700 border-red-300',
      medium: 'bg-yellow-100 text-yellow-700 border-yellow-300',
      low: 'bg-green-100 text-green-700 border-green-300'
    };
    return colors[severity] || colors.medium;
  };

  const exportReport = () => {
    if (!analytics) return;
    
    const report = `
RURAL HEALTH AI - DISEASE SURVEILLANCE REPORT
Generated: ${new Date().toLocaleString()}
Date Range: Last ${dateRange} days

==============================================
SUMMARY STATISTICS
==============================================
Total Cases: ${analytics.totalCases}
High Severity: ${analytics.severity.high}
Medium Severity: ${analytics.severity.medium}
Low Severity: ${analytics.severity.low}

==============================================
TOP SYMPTOMS
==============================================
${analytics.symptoms.map(([symptom, count], idx) => 
  `${idx + 1}. ${symptom}: ${count} cases`
).join('\n')}

==============================================
TOP DISEASES
==============================================
${analytics.diseases.map(([disease, count], idx) => 
  `${idx + 1}. ${disease}: ${count} cases`
).join('\n')}

==============================================
LOCATION HOTSPOTS
==============================================
${analytics.locations.map(([location, count], idx) => 
  `${idx + 1}. ${location}: ${count} cases`
).join('\n')}

==============================================
OUTBREAK ALERTS
==============================================
${analytics.outbreakAlerts.length > 0 
  ? analytics.outbreakAlerts.map(alert => 
      `⚠️ ${alert.location}: ${alert.symptom} (${alert.count} cases) - ${alert.severity.toUpperCase()} RISK`
    ).join('\n')
  : 'No outbreak alerts detected'}

==============================================
AGE DISTRIBUTION
==============================================
0-18 years: ${analytics.ageDistribution['0-18']} cases
19-40 years: ${analytics.ageDistribution['19-40']} cases
41-60 years: ${analytics.ageDistribution['41-60']} cases
60+ years: ${analytics.ageDistribution['60+']} cases
    `;
    
    const blob = new Blob([report], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `health_analytics_${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-100 p-6">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-purple-600 hover:text-purple-700 mb-4 font-semibold"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Dashboard
          </button>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <BarChart3 className="w-8 h-8 text-purple-600" />
              <div>
                <h1 className="text-3xl font-bold text-gray-800">Disease Surveillance Dashboard</h1>
                <p className="text-gray-600 mt-1">Track disease patterns and identify potential outbreaks</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              {/* Date Range Filter */}
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              >
                <option value="7">Last 7 days</option>
                <option value="14">Last 14 days</option>
                <option value="30">Last 30 days</option>
                <option value="90">Last 90 days</option>
                <option value="365">Last year</option>
              </select>
              
              <button
                onClick={loadAnalytics}
                className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                title="Refresh"
              >
                <RefreshCw className="w-5 h-5" />
              </button>
              
              <button
                onClick={exportReport}
                className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                <Download className="w-5 h-5" />
                Export Report
              </button>
            </div>
          </div>
        </div>

        {analytics && (
          <>
            {/* Outbreak Alerts */}
            {analytics.outbreakAlerts.length > 0 && (
              <div className="bg-gradient-to-r from-red-500 to-orange-500 rounded-lg shadow-lg p-6 mb-6 text-white">
                <div className="flex items-center gap-3 mb-4">
                  <AlertTriangle className="w-8 h-8" />
                  <h2 className="text-2xl font-bold">⚠️ Outbreak Alerts Detected!</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {analytics.outbreakAlerts.slice(0, 6).map((alert, idx) => (
                    <div key={idx} className="bg-white/20 backdrop-blur-sm rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-lg">{alert.location}</span>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                          alert.severity === 'high' ? 'bg-red-200 text-red-900' :
                          alert.severity === 'medium' ? 'bg-yellow-200 text-yellow-900' :
                          'bg-green-200 text-green-900'
                        }`}>
                          {alert.severity.toUpperCase()} RISK
                        </span>
                      </div>
                      <p className="text-sm">
                        <strong>{alert.symptom}</strong>: {alert.count} cases reported
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm">Total Cases</p>
                    <p className="text-3xl font-bold text-gray-800 mt-1">{analytics.totalCases}</p>
                  </div>
                  <Users className="w-12 h-12 text-blue-500" />
                </div>
              </div>
              
              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm">High Severity</p>
                    <p className="text-3xl font-bold text-red-600 mt-1">{analytics.severity.high}</p>
                  </div>
                  <AlertTriangle className="w-12 h-12 text-red-500" />
                </div>
              </div>
              
              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm">Active Locations</p>
                    <p className="text-3xl font-bold text-purple-600 mt-1">{analytics.locations.length}</p>
                  </div>
                  <MapPin className="w-12 h-12 text-purple-500" />
                </div>
              </div>
              
              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm">Outbreak Alerts</p>
                    <p className="text-3xl font-bold text-orange-600 mt-1">{analytics.outbreakAlerts.length}</p>
                  </div>
                  <Activity className="w-12 h-12 text-orange-500" />
                </div>
              </div>
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Symptoms */}
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <Activity className="w-6 h-6 text-blue-600" />
                  Most Common Symptoms
                </h3>
                <div className="space-y-3">
                  {analytics.symptoms.map(([symptom, count], idx) => {
                    const percentage = (count / analytics.totalCases * 100).toFixed(1);
                    return (
                      <div key={idx}>
                        <div className="flex justify-between mb-1">
                          <span className="text-gray-700 font-medium capitalize">{symptom}</span>
                          <span className="text-gray-600">{count} cases ({percentage}%)</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-blue-600 h-2 rounded-full transition-all"
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Top Diseases */}
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <TrendingUp className="w-6 h-6 text-red-600" />
                  Disease Distribution
                </h3>
                <div className="space-y-3">
                  {analytics.diseases.map(([disease, count], idx) => {
                    const percentage = (count / analytics.totalCases * 100).toFixed(1);
                    return (
                      <div key={idx}>
                        <div className="flex justify-between mb-1">
                          <span className="text-gray-700 font-medium capitalize">{disease}</span>
                          <span className="text-gray-600">{count} cases ({percentage}%)</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-red-600 h-2 rounded-full transition-all"
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                  {analytics.diseases.length === 0 && (
                    <p className="text-gray-500 text-center py-4">No disease data available</p>
                  )}
                </div>
              </div>

              {/* Location Hotspots */}
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <MapPin className="w-6 h-6 text-purple-600" />
                  Geographic Hotspots
                </h3>
                <div className="space-y-3">
                  {analytics.locations.map(([location, count], idx) => {
                    const percentage = (count / analytics.totalCases * 100).toFixed(1);
                    return (
                      <div key={idx} className="flex items-center justify-between p-3 bg-purple-50 rounded-lg border border-purple-200">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-purple-600 text-white rounded-full flex items-center justify-center font-bold">
                            {idx + 1}
                          </div>
                          <span className="font-semibold text-gray-800">{location}</span>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-bold text-purple-600">{count}</div>
                          <div className="text-xs text-gray-600">{percentage}% of cases</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Age Distribution */}
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <PieChart className="w-6 h-6 text-green-600" />
                  Age Distribution
                </h3>
                <div className="space-y-3">
                  {Object.entries(analytics.ageDistribution).map(([ageGroup, count], idx) => {
                    const percentage = (count / analytics.totalCases * 100).toFixed(1);
                    const colors = ['bg-green-600', 'bg-blue-600', 'bg-orange-600', 'bg-red-600'];
                    return (
                      <div key={idx}>
                        <div className="flex justify-between mb-1">
                          <span className="text-gray-700 font-medium">{ageGroup} years</span>
                          <span className="text-gray-600">{count} cases ({percentage}%)</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className={`${colors[idx]} h-2 rounded-full transition-all`}
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AnalyticsDashboard;
