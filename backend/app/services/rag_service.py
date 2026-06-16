import logging
import uuid
from dataclasses import dataclass

from llama_index.core import Document as LIDocument
from llama_index.core import Settings as LISettings
from llama_index.core import VectorStoreIndex
from llama_index.core.node_parser import SentenceSplitter
from llama_index.embeddings.fastembed import FastEmbedEmbedding
from llama_index.vector_stores.qdrant import QdrantVectorStore
from qdrant_client import QdrantClient
from qdrant_client.http import models as qmodels

from app.core.settings import Settings

logger = logging.getLogger(__name__)


@dataclass
class RetrievedChunk:
    text: str
    score: float
    document_id: str
    filename: str


class RagService:
    def __init__(self):
        self.settings = Settings()
        self._embed_model = FastEmbedEmbedding(model_name="BAAI/bge-small-en-v1.5")
        LISettings.embed_model = self._embed_model
        self._splitter = SentenceSplitter(chunk_size=512, chunk_overlap=64)
        self._client = QdrantClient(url=self.settings.qdrant_url)
        self._ensure_collection()

    def _ensure_collection(self) -> None:
        if self._client.collection_exists(self.settings.qdrant_collection):
            return
        self._client.create_collection(
            collection_name=self.settings.qdrant_collection,
            vectors_config=qmodels.VectorParams(
                size=len(self._embed_model.get_text_embedding("dimension probe")),
                distance=qmodels.Distance.COSINE,
            ),
        )

    def _vector_store(self) -> QdrantVectorStore:
        return QdrantVectorStore(
            client=self._client,
            collection_name=self.settings.qdrant_collection,
        )

    def index_document(
        self,
        *,
        document_id: uuid.UUID,
        filename: str,
        department: str,
        text: str,
    ) -> int:
        nodes = self._splitter.get_nodes_from_documents(
            [
                LIDocument(
                    text=text,
                    metadata={
                        "document_id": str(document_id),
                        "filename": filename,
                        "department": department,
                    },
                )
            ]
        )
        if not nodes:
            return 0

        index = VectorStoreIndex.from_vector_store(
            vector_store=self._vector_store(),
            embed_model=self._embed_model,
        )
        index.insert_nodes(nodes)
        return len(nodes)

    def delete_document_vectors(self, document_id: uuid.UUID) -> None:
        self._client.delete(
            collection_name=self.settings.qdrant_collection,
            points_selector=qmodels.FilterSelector(
                filter=qmodels.Filter(
                    must=[
                        qmodels.FieldCondition(
                            key="document_id",
                            match=qmodels.MatchValue(value=str(document_id)),
                        )
                    ]
                )
            ),
        )

    def retrieve(self, query: str, *, department: str | None = None, document_id: str | None = None, top_k: int = 4) -> list[RetrievedChunk]:
        try:
            from llama_index.core.vector_stores import MetadataFilter, MetadataFilters
            
            filters = None
            if document_id:
                filters = MetadataFilters(
                    filters=[MetadataFilter(key="document_id", value=str(document_id))]
                )

            index = VectorStoreIndex.from_vector_store(
                vector_store=self._vector_store(),
                embed_model=self._embed_model,
            )
            retriever = index.as_retriever(similarity_top_k=top_k, filters=filters)
            nodes = retriever.retrieve(query)
        except Exception as e:
            logger.warning("RAG retrieve failed: %s", e)
            return []

        chunks: list[RetrievedChunk] = []
        for node in nodes:
            meta = node.metadata or {}
            dept = str(meta.get("department", ""))
            if not document_id and department and department != "All" and dept and dept != department:
                continue
            chunks.append(
                RetrievedChunk(
                    text=node.get_content(),
                    score=float(node.score or 0),
                    document_id=str(meta.get("document_id", "")),
                    filename=str(meta.get("filename", "unknown")),
                )
            )
        return chunks[:top_k]

    def build_context(self, chunks: list[RetrievedChunk]) -> str:
        if not chunks:
            return ""
        parts = []
        for i, c in enumerate(chunks, 1):
            parts.append(f"[{i}] Source: {c.filename}\n{c.text}")
        return "\n\n".join(parts)
