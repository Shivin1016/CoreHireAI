import sqlite3

def migrate():
    conn = sqlite3.connect('d:/hiring/hiring/backend/sql_app.db')
    cursor = conn.cursor()
    
    try:
        cursor.execute("ALTER TABLE applications ADD COLUMN ats_score INTEGER")
        print("Added ats_score column")
    except sqlite3.OperationalError:
        print("ats_score column already exists")
        
    try:
        cursor.execute("ALTER TABLE applications ADD COLUMN ats_json TEXT")
        print("Added ats_json column")
    except sqlite3.OperationalError:
        print("ats_json column already exists")

    try:
        cursor.execute("ALTER TABLE applications ADD COLUMN interview_status TEXT DEFAULT 'not_scheduled'")
        print("Added interview_status column")
    except sqlite3.OperationalError:
        print("interview_status column already exists")

    try:
        cursor.execute("ALTER TABLE applications ADD COLUMN interview_score FLOAT")
        print("Added interview_score column")
    except sqlite3.OperationalError:
        print("interview_score column already exists")

    try:
        cursor.execute("ALTER TABLE applications ADD COLUMN interview_summary TEXT")
        print("Added interview_summary column")
    except sqlite3.OperationalError:
        print("interview_summary column already exists")
        
    conn.commit()
    conn.close()

if __name__ == "__main__":
    migrate()
