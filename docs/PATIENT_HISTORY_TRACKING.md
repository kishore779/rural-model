# Patient History Tracking Feature

## Overview
The Patient History Tracking feature allows healthcare workers to view the complete medical history of patients, including all previous visits, symptom progression, and vital signs trends over time.

## Features Implemented

### 1. **Database Enhancements**
- **New Method**: `get_patient_history_summary(patient_name)`
  - Returns complete patient history with visit count, dates, and trends
  - Extracts chief complaints from analysis JSON
  - Tracks vital signs history across all visits
  
- **New Method**: `get_all_patient_names()`
  - Returns list of all unique patient names for search/filtering
  - Sorted alphabetically

### 2. **Backend API Endpoints**
- **GET** `/api/patients/history/{patient_name}`
  - Returns patient history summary with analytics
  - Includes: total visits, first/last visit dates, all cases, vital signs history
  
- **GET** `/api/patients/names`
  - Returns list of all patient names
  - Used for search autocomplete

### 3. **Frontend Components**

#### PatientHistory Component (`frontend/src/components/PatientHistory.jsx`)
A comprehensive patient tracking interface with:

**Features:**
- 🔍 **Patient Search**: Autocomplete search bar with all patient names
- 📊 **Vital Signs Trends**: Visual trend cards showing:
  - Blood Pressure history (last 5 readings)
  - Weight progression (last 5 readings)
  - SpO2 levels (last 5 readings)
  - Trend indicators (increasing/decreasing with color coding)
  
- 📅 **Visit Timeline**: Chronological display of all patient visits
  - Expandable visit cards
  - Latest visit highlighted in blue
  - Visit numbering (newest to oldest)
  - Severity badges (high/medium/low)
  
- 📋 **Detailed Visit Information**:
  - Vital signs for each visit
  - Reported symptoms
  - Chief complaint
  - Medical analysis and assessment
  - Recommendations

**Visual Design:**
- Gradient backgrounds for vitals cards:
  - Red/Pink gradient for Blood Pressure
  - Blue/Cyan gradient for Weight
  - Green/Emerald gradient for SpO2
- Color-coded trend indicators:
  - Green for favorable trends (BP decreasing, SpO2 increasing)
  - Red/Orange for concerning trends (BP increasing, SpO2 decreasing)

#### Integration with Case History
- New **"Patient Tracking"** tab in main navigation
- **View History** button (purple icon) added to each case in Case History
- Clicking the button automatically opens Patient History and loads that patient's data
- Uses sessionStorage for seamless navigation

### 4. **User Interface Updates**

**App.jsx Changes:**
- Added new "Patient Tracking" tab with TrendingUp icon
- Conditional rendering for PatientHistory component
- Full-width layout for optimal data visualization

**CaseHistory.jsx Changes:**
- Added TrendingUp icon import
- New button next to Export button for each case
- Integrated with setCurrentTab for navigation
- Disabled for anonymous patients

## How to Use

### View Patient History
1. Click on **"Patient Tracking"** tab in the main navigation
2. Type patient name in the search bar
3. Select patient from dropdown list
4. View complete history with trends and timeline

### Quick Access from Case History
1. Go to **"Case History"** tab
2. Find a patient case
3. Click the **purple trend icon** (📈) next to the download button
4. Automatically redirects to Patient History for that patient

## Data Visualization

### Vital Signs Trends
- Shows last 5 readings for each vital sign
- Displays change from previous reading
- Color-coded indicators:
  - **Red**: BP increasing, SpO2 decreasing
  - **Green**: BP decreasing, SpO2 increasing
  - **Orange**: Weight increasing

### Visit Timeline
- Reverse chronological order (newest first)
- Numbered visits for easy reference
- Latest visit highlighted with blue border and badge
- Expandable cards for detailed information

## Technical Architecture

### Data Flow
```
Patient Search → getAllPatientNames API
  ↓
Select Patient → getPatientHistorySummary API
  ↓
Display History → Render trends + timeline
```

### Database Query
```python
# Get all cases for patient (ordered by date)
SELECT * FROM cases 
WHERE patient_name LIKE ? 
ORDER BY created_at ASC
```

### API Response Structure
```json
{
  "patient_name": "John Doe",
  "total_visits": 5,
  "first_visit": "2024-01-15T10:30:00",
  "last_visit": "2024-12-20T14:45:00",
  "cases": [
    {
      "id": 123,
      "timestamp": "2024-12-20T14:45:00",
      "severity": "medium",
      "chief_complaint": "Fever and cough",
      "bp": "130/85",
      "weight": 75.5,
      "spo2": 96,
      "original_text": "Patient complaint...",
      "analysis": "{...}"
    }
  ],
  "vitals_history": [
    {
      "date": "2024-12-20T14:45:00",
      "bp": "130/85",
      "weight": 75.5,
      "spo2": 96
    }
  ]
}
```

## Benefits

### For Healthcare Workers
✅ **Quick Patient Overview**: See total visits and date range at a glance
✅ **Trend Analysis**: Identify patterns in vital signs over time
✅ **Symptom Progression**: Track how symptoms change across visits
✅ **Better Decision Making**: Access to historical data improves diagnosis
✅ **Continuity of Care**: Maintain comprehensive patient records

### For Rural Health Settings
✅ **No Internet Required**: All data stored locally in SQLite
✅ **Fast Performance**: Optimized queries for quick retrieval
✅ **Easy Navigation**: Intuitive interface for busy healthcare workers
✅ **Visual Trends**: Graphics make patterns easy to spot

## Future Enhancements

### Potential Additions
- 📊 **Interactive Charts**: Line graphs for vital signs trends
- 📤 **Export Patient Summary**: PDF report of complete patient history
- 🔔 **Alerts**: Notifications for concerning vital sign trends
- 📸 **Medical Images**: Attach photos/scans to visit records
- 🏥 **Diagnoses Tracking**: Track confirmed diagnoses over time
- 💊 **Medication History**: Record prescriptions and compliance

## Files Modified

### Backend
- `backend/database.py`: Added `get_patient_history_summary()` and `get_all_patient_names()`
- `backend/main.py`: Added `/api/patients/history/{patient_name}` and `/api/patients/names` endpoints

### Frontend
- `frontend/src/components/PatientHistory.jsx`: New comprehensive tracking component
- `frontend/src/components/CaseHistory.jsx`: Added "View History" button
- `frontend/src/App.jsx`: Added Patient Tracking tab and routing
- `frontend/src/services/api.js`: Added `getPatientHistorySummary()` and `getAllPatientNames()`

## Testing Checklist

- [x] Backend endpoints return correct data
- [x] Patient search autocomplete works
- [x] Vital signs trends display correctly
- [x] Visit timeline shows all cases
- [x] Expandable visit cards work
- [x] Trend indicators show correct direction
- [x] Navigation from Case History works
- [x] sessionStorage integration for patient selection
- [x] Empty states display properly
- [x] Loading states work correctly

## Deployment Notes

### Prerequisites
- Backend server must be running on port 8000
- Database must have patient cases with vital signs data
- Frontend must be built and served

### No Additional Dependencies
This feature uses existing dependencies:
- React (already installed)
- Lucide icons (already installed)
- Axios (already installed)
- Zustand (already installed)

### Database Migration
No migration needed - uses existing table structure with vital signs columns that were added previously.

---

**Feature Status**: ✅ **COMPLETE AND READY FOR TESTING**

**Version**: 1.0  
**Date**: December 2024  
**Author**: GitHub Copilot AI Assistant
