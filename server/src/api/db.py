"""
Database API Endpoints for document storage and history.

POST /api/db/insert - Insert extracted data into MongoDB
GET /api/db/history - Get history of inserted documents
GET /api/db/document/{document_id} - Get a specific document
DELETE /api/db/document/{document_id} - Delete a document
"""
import logging
from datetime import datetime
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from src.db.repositories.extracted_documents import (
    insert_extracted_document,
    get_user_documents,
    get_document_by_id,
    delete_document,
    update_document
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/db", tags=["database"])


# ============================================
# Request/Response Models
# ============================================

class InsertDocumentRequest(BaseModel):
    """Request to insert extracted data into database."""
    document_id: str = Field(..., description="Unique document identifier from OCR step")
    extracted_json: Dict[str, Any] = Field(..., description="The extracted structured data")
    user_id: str = Field(..., description="ID of the user inserting the document")
    file_name: str = Field(default="", description="Original file name")
    raw_text_preview: str = Field(default="", description="Preview of raw text for reference")
    extraction_confidence: float = Field(default=0.0, description="Overall extraction confidence")
    schema_used: Optional[Dict[str, Any]] = Field(default=None, description="Schema used for extraction")


class InsertDocumentResponse(BaseModel):
    """Response after successful insertion."""
    status: str = "success"
    record_id: str
    document_id: str
    inserted_at: str


class DocumentRecord(BaseModel):
    """A document record from the database."""
    id: str = Field(..., alias="_id")
    document_id: str
    user_id: str
    extracted_data: Dict[str, Any]
    file_name: str
    created_at: str
    extraction_confidence: float
    raw_text_preview: Optional[str] = None
    schema_used: Optional[Dict[str, Any]] = None
    
    class Config:
        populate_by_name = True


class HistoryResponse(BaseModel):
    """Response containing document history."""
    documents: List[DocumentRecord]
    total: int
    page: int
    page_size: int


class UpdateDocumentRequest(BaseModel):
    """Request to update a document's extracted data."""
    extracted_json: Dict[str, Any] = Field(..., description="Updated extracted data")


# ============================================
# Endpoints
# ============================================

@router.post("/insert", response_model=InsertDocumentResponse)
async def insert_document(request: InsertDocumentRequest):
    """
    Insert extracted document data into MongoDB.
    
    This is the final step in the extraction flow:
    1. User uploads document → OCR extracts text
    2. User clicks "Extract with AI" → LLM extracts structured data
    3. User reviews and edits the data
    4. User clicks "Insert" → This endpoint stores the data
    
    The document is stored with:
    - extracted_data: The structured JSON data
    - Metadata: user_id, file_name, timestamps, confidence
    - raw_text_preview: For reference/debugging
    """
    try:
        logger.info(f"Inserting document {request.document_id} for user {request.user_id}")
        
        # Prepare document for insertion
        document = {
            "document_id": request.document_id,
            "user_id": request.user_id,
            "extracted_data": request.extracted_json,
            "file_name": request.file_name,
            "raw_text_preview": request.raw_text_preview[:1000] if request.raw_text_preview else "",
            "extraction_confidence": request.extraction_confidence,
            "schema_used": request.schema_used,
            "created_at": datetime.utcnow().isoformat(),
            "updated_at": datetime.utcnow().isoformat()
        }
        
        # Insert into MongoDB
        record_id = await insert_extracted_document(document)
        
        if not record_id:
            raise HTTPException(
                status_code=500,
                detail="Failed to insert document into database"
            )
        
        logger.info(f"Document inserted successfully: {record_id}")
        
        return InsertDocumentResponse(
            status="success",
            record_id=record_id,
            document_id=request.document_id,
            inserted_at=datetime.utcnow().isoformat()
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to insert document: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Database insertion failed: {str(e)}"
        )


@router.get("/history", response_model=HistoryResponse)
async def get_history(
    user_id: str = Query(..., description="User ID to fetch history for"),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page")
):
    """
    Get history of inserted documents for a user.
    
    Returns paginated list of documents with:
    - Document ID and file name
    - Extracted data
    - Creation date
    - Confidence score
    """
    try:
        logger.info(f"Fetching history for user {user_id}, page {page}")
        
        # Calculate skip for pagination
        skip = (page - 1) * page_size
        
        # Fetch documents from MongoDB
        documents, total = await get_user_documents(
            user_id=user_id,
            skip=skip,
            limit=page_size
        )
        
        # Convert to response format
        doc_records = []
        for doc in documents:
            doc_records.append(DocumentRecord(
                _id=str(doc.get("_id", "")),
                document_id=doc.get("document_id", ""),
                user_id=doc.get("user_id", ""),
                extracted_data=doc.get("extracted_data", {}),
                file_name=doc.get("file_name", ""),
                created_at=doc.get("created_at", ""),
                extraction_confidence=doc.get("extraction_confidence", 0.0),
                raw_text_preview=doc.get("raw_text_preview"),
                schema_used=doc.get("schema_used")
            ))
        
        return HistoryResponse(
            documents=doc_records,
            total=total,
            page=page,
            page_size=page_size
        )
        
    except Exception as e:
        logger.error(f"Failed to fetch history: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch history: {str(e)}"
        )


@router.get("/document/{document_id}")
async def get_document(document_id: str):
    """
    Get a specific document by ID.
    """
    try:
        document = await get_document_by_id(document_id)
        
        if not document:
            raise HTTPException(
                status_code=404,
                detail=f"Document not found: {document_id}"
            )
        
        # Convert ObjectId to string
        document["_id"] = str(document["_id"])
        
        return document
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get document: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to get document: {str(e)}"
        )


@router.put("/document/{document_id}")
async def update_document_data(document_id: str, request: UpdateDocumentRequest):
    """
    Update a document's extracted data.
    
    Use this when user edits the extracted JSON after insertion.
    """
    try:
        logger.info(f"Updating document: {document_id}")
        
        success = await update_document(
            document_id=document_id,
            updates={
                "extracted_data": request.extracted_json,
                "updated_at": datetime.utcnow().isoformat()
            }
        )
        
        if not success:
            raise HTTPException(
                status_code=404,
                detail=f"Document not found: {document_id}"
            )
        
        return {"status": "success", "document_id": document_id}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to update document: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to update document: {str(e)}"
        )


@router.delete("/document/{document_id}")
async def delete_document_by_id(document_id: str):
    """
    Delete a document from the database.
    """
    try:
        logger.info(f"Deleting document: {document_id}")
        
        success = await delete_document(document_id)
        
        if not success:
            raise HTTPException(
                status_code=404,
                detail=f"Document not found: {document_id}"
            )
        
        return {"status": "success", "document_id": document_id}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to delete document: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to delete document: {str(e)}"
        )


@router.get("/health")
async def db_health_check():
    """Check database connection status."""
    from src.db.mongo import get_client
    
    client = get_client()
    if client is None:
        return {"status": "disconnected", "message": "MongoDB not configured"}
    
    try:
        # Ping the database
        await client.admin.command('ping')
        return {"status": "connected", "database": "MongoDB Atlas"}
    except Exception as e:
        return {"status": "error", "message": str(e)}
