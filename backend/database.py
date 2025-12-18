# backend/database.py
import sqlite3
import json
from datetime import datetime

class Database:
    def __init__(self, db_path="database/health_records.db"):
        # Get absolute path relative to backend directory
        import os
        backend_dir = os.path.dirname(os.path.abspath(__file__))
        project_root = os.path.dirname(backend_dir)
        self.db_path = os.path.join(project_root, db_path)
        
        # Create database directory if it doesn't exist
        os.makedirs(os.path.dirname(self.db_path), exist_ok=True)
        
        self.init_db()
    
    def init_db(self):
        """Create tables if they don't exist"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS cases (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                patient_name TEXT,
                patient_age INTEGER,
                patient_gender TEXT,
                patient_village TEXT,
                patient_bp TEXT,
                patient_weight REAL,
                patient_spo2 INTEGER,
                patient_medical_history TEXT,
                audio_path TEXT,
                tamil_text TEXT,
                english_text TEXT,
                analysis_json TEXT,
                soap_note TEXT,
                severity TEXT,
                triage_decision TEXT,
                timestamp TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)
        
        conn.commit()
        conn.close()
        print("Database initialized!")
    
    def save_case(self, case_data):
        """Save a new case"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        patient_info = case_data.get('patient_info', {})
        analysis = case_data.get('analysis', {})
        
        cursor.execute("""
            INSERT INTO cases (
                patient_name, patient_age, patient_gender, patient_village,
                patient_bp, patient_weight, patient_spo2, patient_medical_history,
                audio_path, tamil_text, english_text, analysis_json,
                soap_note, severity, triage_decision, timestamp
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            patient_info.get('name'),
            patient_info.get('age'),
            patient_info.get('gender'),
            patient_info.get('village'),
            patient_info.get('bp'),
            patient_info.get('weight'),
            patient_info.get('spo2'),
            patient_info.get('medical_history'),
            case_data.get('audio_path'),
            case_data.get('tamil_text'),
            case_data.get('english_text'),
            json.dumps(analysis),
            case_data.get('soap_note'),
            analysis.get('severity'),
            analysis.get('triage_decision'),
            case_data.get('timestamp')
        ))
        
        case_id = cursor.lastrowid
        conn.commit()
        conn.close()
        
        return case_id
    
    def get_all_cases(self):
        """Get all cases"""
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        
        cursor.execute("SELECT * FROM cases ORDER BY created_at DESC")
        rows = cursor.fetchall()
        
        cases = []
        for row in rows:
            case = dict(row)
            # Reconstruct patient_info object for frontend
            case['patient_info'] = {
                'name': case.get('patient_name'),
                'age': case.get('patient_age'),
                'gender': case.get('patient_gender'),
                'village': case.get('patient_village'),
                'bp': case.get('patient_bp'),
                'weight': case.get('patient_weight'),
                'spo2': case.get('patient_spo2'),
                'medical_history': case.get('patient_medical_history')
            }
            # Parse analysis JSON if it exists
            if case.get('analysis_json'):
                try:
                    case['analysis'] = json.loads(case['analysis_json'])
                except:
                    case['analysis'] = None
            # Use english_text as original_text if tamil_text doesn't exist
            if not case.get('original_text'):
                case['original_text'] = case.get('english_text') or case.get('tamil_text')
            cases.append(case)

        conn.close()

        return cases
    
    def get_patient_history_summary(self, patient_name):
        """Get patient history summary with visit count and trends"""
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        
        # Get all cases for patient
        cursor.execute(
            "SELECT * FROM cases WHERE patient_name LIKE ? ORDER BY created_at ASC",
            (f"%{patient_name}%",)
        )
        rows = cursor.fetchall()
        
        if not rows:
            conn.close()
            return None
        
        cases = []
        vitals_history = []
        
        for row in rows:
            case = dict(row)
            timestamp = case.get('timestamp') or case.get('created_at')
            
            # Parse analysis JSON
            chief_complaint = None
            analysis_data = None
            if case.get('analysis_json'):
                try:
                    analysis_data = json.loads(case['analysis_json'])
                    chief_complaint = analysis_data.get('chief_complaint') or analysis_data.get('symptoms')
                except:
                    pass
            
            cases.append({
                'id': case['id'],
                'timestamp': timestamp,
                'severity': case.get('severity'),
                'chief_complaint': chief_complaint,
                'bp': case.get('patient_bp'),
                'weight': case.get('patient_weight'),
                'spo2': case.get('patient_spo2'),
                'original_text': case.get('original_text') or case.get('english_text') or case.get('tamil_text'),
                'analysis': analysis_data,  # Return parsed JSON object
                'soap_note': case.get('soap_note')  # Include SOAP note
            })
            
            # Track vital signs
            if case.get('patient_bp') or case.get('patient_weight') or case.get('patient_spo2'):
                vitals_history.append({
                    'date': timestamp,
                    'bp': case.get('patient_bp'),
                    'weight': case.get('patient_weight'),
                    'spo2': case.get('patient_spo2')
                })
        
        conn.close()
        
        return {
            'patient_name': patient_name,
            'total_visits': len(cases),
            'first_visit': cases[0]['timestamp'] if cases else None,
            'last_visit': cases[-1]['timestamp'] if cases else None,
            'cases': cases,
            'vitals_history': vitals_history
        }
    
    def get_all_patient_names(self):
        """Get list of all unique patient names"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute(
            "SELECT DISTINCT patient_name FROM cases WHERE patient_name IS NOT NULL AND patient_name != '' ORDER BY patient_name"
        )
        names = [row[0] for row in cursor.fetchall()]
        
        conn.close()
        return names
    
    def get_case(self, case_id):
        """Get specific case with frontend-compatible format"""
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        
        cursor.execute("SELECT * FROM cases WHERE id = ?", (case_id,))
        row = cursor.fetchone()
        
        conn.close()
        
        if not row:
            return None
        
        case = dict(row)
        
        # Helper function to handle empty/null values
        def get_value_or_default(value, default="Not provided"):
            if value is None or value == '' or value == 'None' or value == 'undefined':
                return default
            return value
        
        # Reconstruct patient object with frontend-compatible keys
        case['patient'] = {
            'full_name': get_value_or_default(case.get('patient_name')),
            'age': get_value_or_default(case.get('patient_age')),
            'gender': get_value_or_default(case.get('patient_gender')),
            'location': get_value_or_default(case.get('patient_village'))
        }
        
        # Also keep patient_info for backward compatibility
        case['patient_info'] = {
            'name': get_value_or_default(case.get('patient_name')),
            'age': get_value_or_default(case.get('patient_age')),
            'gender': get_value_or_default(case.get('patient_gender')),
            'village': get_value_or_default(case.get('patient_village')),
            'bp': get_value_or_default(case.get('patient_bp')),
            'weight': get_value_or_default(case.get('patient_weight')),
            'spo2': get_value_or_default(case.get('patient_spo2')),
            'medical_history': get_value_or_default(case.get('patient_medical_history'))
        }
        
        # Add symptoms field (using original_text or tamil_text)
        case['symptoms'] = get_value_or_default(
            case.get('original_text') or case.get('english_text') or case.get('tamil_text')
        )
        
        # Parse analysis JSON if it exists
        if case.get('analysis_json'):
            try:
                case['analysis'] = json.loads(case['analysis_json'])
            except:
                case['analysis'] = None
        
        # Use english_text as original_text if tamil_text doesn't exist
        if not case.get('original_text'):
            case['original_text'] = case.get('english_text') or case.get('tamil_text')
        
        return case
    
    def get_patient_cases(self, patient_name):
        """Get all cases for a patient"""
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        
        cursor.execute(
            "SELECT * FROM cases WHERE patient_name LIKE ? ORDER BY created_at DESC",
            (f"%{patient_name}%",)
        )
        rows = cursor.fetchall()
        
        cases = []
        for row in rows:
            case = dict(row)
            # Reconstruct patient_info object for frontend
            case['patient_info'] = {
                'name': case.get('patient_name'),
                'age': case.get('patient_age'),
                'gender': case.get('patient_gender'),
                'village': case.get('patient_village'),
                'bp': case.get('patient_bp'),
                'weight': case.get('patient_weight'),
                'spo2': case.get('patient_spo2'),
                'medical_history': case.get('patient_medical_history')
            }
            # Parse analysis JSON if it exists
            if case.get('analysis_json'):
                try:
                    case['analysis'] = json.loads(case['analysis_json'])
                except:
                    case['analysis'] = None
            # Use english_text as original_text if tamil_text doesn't exist
            if not case.get('original_text'):
                case['original_text'] = case.get('english_text') or case.get('tamil_text')
            cases.append(case)
        
        conn.close()
        
        return cases