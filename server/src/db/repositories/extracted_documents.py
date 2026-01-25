"""
MongoDB Repository for Extracted Documents.

Handles all database operations for the extracted_documents collection:
- Insert new documents
- Query user documents (with pagination)
- Get/Update/Delete documents
- Index management
"""
import logging
from typing import Optional, Dict, Any, List, Tuple
from datetime import datetime

from src.db.mongo import get_db

logger = logging.getLogger(__name__)

# Collection name
COLLECTION_NAME = "extracted_documents"


async def get_collection():
    """Get the extracted_documents collection."""
    db = get_db()
    if db is None:
        logger.warning("MongoDB not configured, using fallback")
        return None
    return db[COLLECTION_NAME]


async def ensure_indexes():
    """Create indexes for efficient queries."""
    collection = await get_collection()
    if collection is None:
        return
    
    try:
        # Index for user queries (history page)
        await collection.create_index("user_id")
        
        # Index for document lookups
        await collection.create_index("document_id", unique=True)
        
        # Compound index for user + date sorting
        await collection.create_index([("user_id", 1), ("created_at", -1)])
        
        logger.info("Database indexes created successfully")
    except Exception as e:
        logger.error(f"Failed to create indexes: {e}")


async def insert_extracted_document(document: Dict[str, Any]) -> Optional[str]:
    """
    Insert a new extracted document into the database.
    
    Args:
        document: Document data to insert
            - document_id: Unique document identifier
            - user_id: User who created the document
            - extracted_data: The structured JSON data
            - file_name: Original file name
            - created_at: Timestamp
            - extraction_confidence: Confidence score
            
    Returns:
        The inserted document's ID as string, or None if failed
    """
    collection = await get_collection()
    
    if collection is None:
        # Fallback: return a mock ID (for development without MongoDB)
        logger.warning("MongoDB not available, using mock insert")
        return document.get("document_id", "mock-id")
    
    try:
        # Add timestamp if not present
        if "created_at" not in document:
            document["created_at"] = datetime.utcnow().isoformat()
        
        result = await collection.insert_one(document)
        return str(result.inserted_id)
        
    except Exception as e:
        logger.error(f"Failed to insert document: {e}", exc_info=True)
        return None


async def get_user_documents(
    user_id: str,
    skip: int = 0,
    limit: int = 20
) -> Tuple[List[Dict[str, Any]], int]:
    """
    Get documents for a specific user with pagination.
    
    Args:
        user_id: User ID to filter by
        skip: Number of documents to skip
        limit: Maximum documents to return
        
    Returns:
        Tuple of (documents list, total count)
    """
    collection = await get_collection()
    
    if collection is None:
        logger.warning("MongoDB not available, returning empty list")
        return [], 0
    
    try:
        # Query filter
        query = {"user_id": user_id}
        
        # Get total count
        total = await collection.count_documents(query)
        
        # Get paginated documents, sorted by created_at descending
        cursor = collection.find(query).sort("created_at", -1).skip(skip).limit(limit)
        documents = await cursor.to_list(length=limit)
        
        return documents, total
        
    except Exception as e:
        logger.error(f"Failed to get user documents: {e}", exc_info=True)
        return [], 0


async def get_document_by_id(document_id: str) -> Optional[Dict[str, Any]]:
    """
    Get a specific document by its document_id.
    
    Args:
        document_id: The unique document identifier
        
    Returns:
        Document data or None if not found
    """
    collection = await get_collection()
    
    if collection is None:
        logger.warning("MongoDB not available")
        return None
    
    try:
        document = await collection.find_one({"document_id": document_id})
        return document
        
    except Exception as e:
        logger.error(f"Failed to get document: {e}", exc_info=True)
        return None


async def update_document(
    document_id: str,
    updates: Dict[str, Any]
) -> bool:
    """
    Update a document's data.
    
    Args:
        document_id: Document to update
        updates: Fields to update
        
    Returns:
        True if update was successful
    """
    collection = await get_collection()
    
    if collection is None:
        logger.warning("MongoDB not available")
        return False
    
    try:
        # Add updated_at timestamp
        updates["updated_at"] = datetime.utcnow().isoformat()
        
        result = await collection.update_one(
            {"document_id": document_id},
            {"$set": updates}
        )
        
        return result.modified_count > 0
        
    except Exception as e:
        logger.error(f"Failed to update document: {e}", exc_info=True)
        return False


async def delete_document(document_id: str) -> bool:
    """
    Delete a document from the database.
    
    Args:
        document_id: Document to delete
        
    Returns:
        True if deletion was successful
    """
    collection = await get_collection()
    
    if collection is None:
        logger.warning("MongoDB not available")
        return False
    
    try:
        result = await collection.delete_one({"document_id": document_id})
        return result.deleted_count > 0
        
    except Exception as e:
        logger.error(f"Failed to delete document: {e}", exc_info=True)
        return False


async def get_documents_by_query(
    query: Dict[str, Any],
    skip: int = 0,
    limit: int = 20,
    sort_field: str = "created_at",
    sort_order: int = -1
) -> List[Dict[str, Any]]:
    """
    Generic query function for advanced filtering.
    
    Args:
        query: MongoDB query filter
        skip: Documents to skip
        limit: Max documents to return
        sort_field: Field to sort by
        sort_order: 1 for ascending, -1 for descending
        
    Returns:
        List of matching documents
    """
    collection = await get_collection()
    
    if collection is None:
        return []
    
    try:
        cursor = collection.find(query).sort(sort_field, sort_order).skip(skip).limit(limit)
        documents = await cursor.to_list(length=limit)
        return documents
        
    except Exception as e:
        logger.error(f"Failed to query documents: {e}", exc_info=True)
        return []


async def count_user_documents(user_id: str) -> int:
    """
    Count total documents for a user.
    
    Args:
        user_id: User ID to count documents for
        
    Returns:
        Total document count
    """
    collection = await get_collection()
    
    if collection is None:
        return 0
    
    try:
        return await collection.count_documents({"user_id": user_id})
    except Exception as e:
        logger.error(f"Failed to count documents: {e}", exc_info=True)
        return 0
