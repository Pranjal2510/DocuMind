"""In-memory store for extracted document data."""
from typing import Dict, Any, Optional

# Simple in-memory store. Replace with a database for production use.
_store: Dict[str, Dict[str, Any]] = {}


def save_document_data(
    file_id: str,
    text: str,
    extracted_data: Dict[str, Any],
    metadata: Optional[Dict[str, Any]] = None,
) -> None:
    """Save extracted text and structured data for a document."""
    _store[file_id] = {
        "text": text,
        "extracted_data": extracted_data,
        "metadata": metadata or {},
    }


def get_document_data(file_id: str) -> Optional[Dict[str, Any]]:
    """Retrieve stored document data by file_id."""
    return _store.get(file_id)


def list_documents() -> Dict[str, Dict[str, Any]]:
    """List all stored documents (for debugging)."""
    return _store


def is_empty() -> bool:
    return len(_store) == 0

