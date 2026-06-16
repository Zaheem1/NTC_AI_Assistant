import os
import sys

# add current dir to path to allow importing app
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.services.rag_service import RagService

r = RagService()
chunks = r.retrieve('tell me about this docx', document_id='8444660a-2fbe-4278-87f6-6107d584ec88') # using random id from db, or just without id
print("Retrieved chunks:", len(chunks))
for c in chunks:
    print(c.filename, c.score, c.text[:50])
