import os
from sqlalchemy import create_engine, text

DATABASE_URL = "postgresql+psycopg://ntc:ntc@127.0.0.1:5432/ntc"
engine = create_engine(DATABASE_URL)

try:
    with engine.connect() as conn:
        result = conn.execute(text("SELECT id, status, chunk_count, error_message FROM documents"))
        for row in result:
            print(f"Doc: {row.id}, Status: {row.status}, Chunks: {row.chunk_count}, Error: {row.error_message}")
except Exception as e:
    print(f"Error: {e}")
