import React, { useState } from 'react';
import { User, Calendar, MapPin, FileText, Activity, Weight, Heart } from 'lucide-react';
import useStore from '../store/useStore';

const PatientForm = () => {
  const { patient, updatePatient, setCurrentStep } = useStore();
  const [errors, setErrors] = useState({});

  const validateForm = () => {
    const newErrors = {};
    
    if (!patient.name || !patient.name.trim()) {
      newErrors.name = 'Patient name is required';
    }
    
    if (!patient.age || patient.age <= 0) {
      newErrors.age = 'Valid age is required';
    }
    
    if (!patient.gender) {
      newErrors.gender = 'Gender is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validateForm()) {
      setCurrentStep(2); // Move to symptoms step
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Patient Information</h2>
        <p className="text-sm text-gray-500 mt-1">Step 1: Enter patient details</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <User className="inline w-4 h-4 mr-2" />
            Patient Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={patient.name}
            onChange={(e) => updatePatient('name', e.target.value)}
            placeholder="Enter patient name"
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              errors.name ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
        </div>

        {/* Age and Gender */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Calendar className="inline w-4 h-4 mr-2" />
              Age <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              value={patient.age}
              onChange={(e) => updatePatient('age', e.target.value)}
              placeholder="Age"
              min="0"
              max="150"
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                errors.age ? 'border-red-500' : 'border-gray-300'
              }`}
            />
            {errors.age && <p className="text-red-500 text-xs mt-1">{errors.age}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Gender <span className="text-red-500">*</span>
            </label>
            <select
              value={patient.gender}
              onChange={(e) => updatePatient('gender', e.target.value)}
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                errors.gender ? 'border-red-500' : 'border-gray-300'
              }`}
            >
              <option value="">Select</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
            {errors.gender && <p className="text-red-500 text-xs mt-1">{errors.gender}</p>}
          </div>
        </div>

        {/* Village */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <MapPin className="inline w-4 h-4 mr-2" />
            Village/Location
          </label>
          <input
            type="text"
            value={patient.village}
            onChange={(e) => updatePatient('village', e.target.value)}
            placeholder="Enter village or location"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Vital Signs */}
        <div className="border-t pt-4 mt-4">
          <h3 className="text-lg font-semibold text-gray-700 mb-3">Vital Signs</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Blood Pressure */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Heart className="inline w-4 h-4 mr-2 text-red-500" />
                Blood Pressure
              </label>
              <input
                type="text"
                value={patient.bp}
                onChange={(e) => updatePatient('bp', e.target.value)}
                placeholder="e.g., 120/80"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Weight */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Weight className="inline w-4 h-4 mr-2 text-green-500" />
                Weight (kg)
              </label>
              <input
                type="number"
                value={patient.weight}
                onChange={(e) => updatePatient('weight', e.target.value)}
                placeholder="e.g., 65"
                step="0.1"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* SpO2 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Activity className="inline w-4 h-4 mr-2 text-blue-500" />
                SpO2 (%)
              </label>
              <input
                type="number"
                value={patient.spo2}
                onChange={(e) => updatePatient('spo2', e.target.value)}
                placeholder="e.g., 98"
                min="0"
                max="100"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Medical History */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <FileText className="inline w-4 h-4 mr-2" />
            Medical History (Optional)
          </label>
          <textarea
            value={patient.medicalHistory}
            onChange={(e) => updatePatient('medicalHistory', e.target.value)}
            placeholder="Previous conditions, medications, allergies..."
            rows="3"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          />
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white font-semibold py-3 px-6 rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all duration-300 shadow-md hover:shadow-lg"
        >
          Continue to Symptoms →
        </button>
      </form>

      {/* Info Box */}
      <div className="mt-6 p-4 bg-blue-50 border-l-4 border-blue-500 rounded">
        <p className="text-sm text-blue-800">
          💡 <strong>Tip:</strong> Complete patient information helps generate more accurate medical assessments.
        </p>
      </div>
    </div>
  );
};

export default PatientForm;
