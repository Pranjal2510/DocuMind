"""Repository for processed documents stored in MongoDB."""
from __future__ import annotations

from typing import Any, Dict, Optional
from datetime import datetime, timezone

from src.db.mongo import get_collection


async def upsert_processed_document(
    *,
    file_id: str,
    text: str,
    extracted_data: Dict[str, Any],
    metadata: Optional[Dict[str, Any]] = None,
) -> bool:
    """Insert or update a processed document. Returns True if stored in Mongo, False if Mongo not configured."""
    col = get_collection()
    if col is None:
        return False

    doc = {
        "file_id": file_id,
        "text": text,
        "extracted_data": extracted_data,
        "metadata": metadata or {},
        "created_at": datetime.now(timezone.utc),
    }

    await col.update_one({"file_id": file_id}, {"$set": doc}, upsert=True)
    return True


async def get_processed_document(file_id: str) -> Optional[Dict[str, Any]]:
    """Fetch a processed document by file_id."""
    col = get_collection()
    if col is None:
        return None
    doc = await col.find_one({"file_id": file_id}, {"_id": 0})
    return doc
