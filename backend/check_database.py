#!/usr/bin/env python3
"""
Test script to check what's in the database
"""
import sys
import os
sys.path.append(os.path.dirname(__file__))

from database import Database

db = Database()

print("=" * 60)
print("DATABASE CONTENTS CHECK")
print("=" * 60)

cases = db.get_all_cases()

print(f"\nTotal cases: {len(cases)}\n")

for case in cases[:5]:  # Show first 5 cases
    print(f"Case #{case['id']}:")
    print(f"  Created: {case.get('created_at', 'N/A')}")
    print(f"  Patient Info:")
    patient_info = case.get('patient_info', {})
    print(f"    - Name: '{patient_info.get('name')}'")
    print(f"    - Age: {patient_info.get('age')}")
    print(f"    - Gender: {patient_info.get('gender')}")
    print(f"    - Village: {patient_info.get('village')}")
    print(f"    - BP: {patient_info.get('bp')}")
    print(f"    - Weight: {patient_info.get('weight')}")
    print(f"    - SpO2: {patient_info.get('spo2')}")
    print(f"  Symptoms: {(case.get('tamil_text') or case.get('english_text') or case.get('original_text', ''))[:50]}...")
    print("-" * 60)

print("\n" + "=" * 60)
