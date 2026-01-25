"""
OCR API Endpoint for text extraction from documents.

POST /api/ocr/extract
- Accepts file upload
- Performs OCR to extract text
- Returns document_id, raw_text, and preview
"""
import os
import uuid
import logging
from datetime import datetime
from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel
from typing import Optional

from src.config import settings
from src.services.ocr_service import ocr_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ocr", tags=["ocr"])


# ============================================
# Response Models
# ============================================

class OCRExtractResponse(BaseModel):
    """Response model for OCR extraction."""
    document_id: str
    raw_text: str
    preview_text: str
    file_name: str
    file_type: str
    char_count: int
    extracted_at: str


class ErrorResponse(BaseModel):
    """Error response model."""
    error: str
    detail: Optional[str] = None


# ============================================
# Helper Functions
# ============================================

def ensure_directories():
    """Ensure upload and temp directories exist."""
    os.makedirs(settings.upload_dir, exist_ok=True)
    os.makedirs(settings.temp_dir, exist_ok=True)


# ============================================
# Endpoints
# ============================================

@router.post("/extract", response_model=OCRExtractResponse)
async def extract_text_from_document(
    file: UploadFile = File(..., description="Document file (PDF, PNG, JPG, etc.)")
):
    """
    Extract text from an uploaded document using OCR.
    
    Supports:
    - PDF files (converted to images, then OCR)
    - Image files (PNG, JPG, JPEG, BMP, TIFF, GIF)
    
    Returns:
    - document_id: Unique identifier for this document (use in subsequent calls)
    - raw_text: Full extracted text
    - preview_text: First 1000 characters for preview
    - file_name: Original file name
    - file_type: MIME type of the file
    - char_count: Number of characters extracted
    """
    ensure_directories()
    
    # Generate unique document ID
    document_id = str(uuid.uuid4())
    
    # Validate file type
    file_type = file.content_type or ""
    allowed_types = [
        "application/pdf",
        "image/jpeg",
        "image/png",
        "image/gif",
        "image/bmp",
        "image/tiff"
    ]
    
    # Also check by extension if content type is not reliable
    allowed_extensions = ('.pdf', '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.tif')
    file_ext = os.path.splitext(file.filename or "")[1].lower()
    
    if not any(allowed in file_type.lower() for allowed in allowed_types):
        if file_ext not in allowed_extensions:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file type: {file_type}. Allowed: PDF, PNG, JPG, JPEG, GIF, BMP, TIFF"
            )
    
    # Read file content
    try:
        file_content = await file.read()
    except Exception as e:
        logger.error(f"Failed to read uploaded file: {e}")
        raise HTTPException(status_code=400, detail="Failed to read uploaded file")
    
    # Check file size
    if len(file_content) > settings.max_file_size:
        raise HTTPException(
            status_code=413,
            detail=f"File size exceeds maximum allowed size of {settings.max_file_size / 1024 / 1024:.1f}MB"
        )
    
    # Save to temp file for processing
    temp_file_path = os.path.join(settings.temp_dir, f"{document_id}{file_ext}")
    
    try:
        with open(temp_file_path, "wb") as f:
            f.write(file_content)
        
        # Perform OCR
        logger.info(f"Starting OCR for document: {document_id} ({file.filename})")
        raw_text, preview_text = ocr_service.extract_text(temp_file_path, file_type)
        
        if not raw_text.strip():
            raise HTTPException(
                status_code=422,
                detail="No text could be extracted from the document. The document may be empty or unreadable."
            )
        
        logger.info(f"OCR completed: {len(raw_text)} characters extracted")
        
        # Move to permanent storage
        permanent_path = os.path.join(settings.upload_dir, f"{document_id}{file_ext}")
        os.rename(temp_file_path, permanent_path)
        
        return OCRExtractResponse(
            document_id=document_id,
            raw_text=raw_text,
            preview_text=preview_text,
            file_name=file.filename or "unknown",
            file_type=file_type,
            char_count=len(raw_text),
            extracted_at=datetime.utcnow().isoformat()
        )
        
    except HTTPException:
        raise
    except RuntimeError as e:
        logger.error(f"OCR failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        logger.error(f"Unexpected error during OCR: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"OCR processing failed: {str(e)}")
    finally:
        # Clean up temp file if it still exists
        if os.path.exists(temp_file_path):
            try:
                os.remove(temp_file_path)
            except:
                pass


@router.get("/health")
async def ocr_health_check():
    """Check if OCR service is available."""
    return {
        "status": "ok",
        "tesseract_available": ocr_service.tesseract_available,
        "pdf2image_available": ocr_service.pdf2image_available
    }
