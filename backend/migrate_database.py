#!/usr/bin/env python3
"""
Database migration script to add vital signs columns to existing cases table
"""
import sqlite3
import os

def migrate_database():
    # Get database path
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.dirname(backend_dir)
    db_path = os.path.join(project_root, "database", "health_records.db")
    
    if not os.path.exists(db_path):
        print(f"❌ Database not found at {db_path}")
        print("No migration needed - database will be created with new schema.")
        return
    
    print(f"Found database at: {db_path}")
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # Check if columns already exist
    cursor.execute("PRAGMA table_info(cases)")
    columns = [row[1] for row in cursor.fetchall()]
    
    print(f"\nCurrent columns: {columns}")
    
    # Add missing columns
    columns_to_add = [
        ("patient_bp", "TEXT"),
        ("patient_weight", "REAL"),
        ("patient_spo2", "INTEGER"),
        ("patient_medical_history", "TEXT")
    ]
    
    for col_name, col_type in columns_to_add:
        if col_name not in columns:
            try:
                print(f"Adding column: {col_name} ({col_type})")
                cursor.execute(f"ALTER TABLE cases ADD COLUMN {col_name} {col_type}")
                conn.commit()
                print(f"✅ Added column: {col_name}")
            except sqlite3.OperationalError as e:
                print(f"⚠️  Column {col_name} might already exist: {e}")
        else:
            print(f"✓ Column {col_name} already exists")
    
    # Verify new schema
    cursor.execute("PRAGMA table_info(cases)")
    updated_columns = [row[1] for row in cursor.fetchall()]
    
    print(f"\n✅ Migration complete!")
    print(f"Updated columns: {updated_columns}")
    
    conn.close()

if __name__ == "__main__":
    print("=" * 60)
    print("DATABASE MIGRATION SCRIPT")
    print("=" * 60)
    print("\nThis script will add vital signs columns to the cases table.")
    print("Existing data will be preserved.\n")
    
    migrate_database()
    
    print("\n" + "=" * 60)
    print("Migration finished. You can now restart the backend server.")
    print("=" * 60)
