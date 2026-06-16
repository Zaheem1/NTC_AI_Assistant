import os
import shutil
import redis
import subprocess
from qdrant_client import QdrantClient
from app.core.settings import Settings

def reset_all():
    settings = Settings()
    
    print("1. Resetting Postgres Database...")
    try:
        subprocess.run(["alembic", "downgrade", "base"], check=True)
        subprocess.run(["alembic", "upgrade", "head"], check=True)
        print("Postgres Database reset complete.")
    except Exception as e:
        print(f"Failed to reset Postgres via alembic: {e}")
    
    print("2. Resetting Redis...")
    try:
        r = redis.from_url(settings.redis_url)
        r.flushall()
        print("Redis flushed.")
    except Exception as e:
        print(f"Redis reset failed: {e}")
        
    print("3. Resetting Qdrant...")
    try:
        q = QdrantClient(url=settings.qdrant_url)
        if q.collection_exists(settings.qdrant_collection):
            q.delete_collection(settings.qdrant_collection)
            print("Qdrant collection deleted.")
        else:
            print("Qdrant collection doesn't exist.")
    except Exception as e:
        print(f"Qdrant reset failed: {e}")
        
    print("4. Clearing uploads directory...")
    upload_dir = settings.upload_dir
    if os.path.exists(upload_dir):
        shutil.rmtree(upload_dir)
    os.makedirs(upload_dir, exist_ok=True)
    print("Uploads directory cleared.")
    
    print("\nAll data reset successfully. You will need to restart your uvicorn server!")

if __name__ == "__main__":
    reset_all()
