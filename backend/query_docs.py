import os
from sqlalchemy import create_engine, text

DATABASE_URL = "postgresql+psycopg://ntc:ntc@127.0.0.1:5432/ntc"
engine = create_engine(DATABASE_URL)

try:
    with engine.connect() as conn:
        result = conn.execute(text("SELECT id, original_filename, status, error_message FROM documents"))
        for row in result:
            print(f"Doc: {row.id}, File: {row.original_filename}, Status: {row.status}, Error: {row.error_message}")
except Exception as e:
    print(f"Error: {e}")
