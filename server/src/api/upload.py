"""Upload endpoint for document processing."""
import os
import time
import uuid
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from fastapi.responses import JSONResponse
from typing import Optional
import json
import logging

from src.config import settings
from src.models.schemas import UploadResponse, ErrorResponse, ExtractionSchema
from src.services.file_processor import FileProcessor
from src.services.llm_service import LLMService
from src.services.memory_store import save_document_data
from src.db.repositories.processed_docs import upsert_processed_document

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/upload", tags=["upload"])

# Initialize services
file_processor = FileProcessor(tesseract_cmd=settings.tesseract_cmd)
llm_service = LLMService(
    provider=settings.llm_provider,
    model=settings.llm_model,
    openai_api_key=settings.openai_api_key,
    anthropic_api_key=settings.anthropic_api_key,
    gemini_api_key=settings.gemini_api_key
)


def ensure_directories():
    """Ensure upload and temp directories exist."""
    Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
    Path(settings.temp_dir).mkdir(parents=True, exist_ok=True)


@router.post("", response_model=UploadResponse)
async def upload_and_extract(
    file: UploadFile = File(..., description="Document file to process"),
    schema: Optional[str] = Form(None, description="JSON schema for extraction"),
):
    """Upload a document and extract structured data.
    
    Args:
        file: Document file (PDF, DOCX, or image)
        schema: Optional JSON schema defining fields to extract
        
    Returns:
        UploadResponse with extracted data and text preview
    """
    start_time = time.time()
    file_id = str(uuid.uuid4())
    
    try:
        ensure_directories()
        
        # Validate file size
        file_content = await file.read()
        if len(file_content) > settings.max_file_size:
            raise HTTPException(
                status_code=413,
                detail=f"File size exceeds maximum allowed size of {settings.max_file_size / 1024 / 1024}MB"
            )
        
        # Validate file type
        file_type = file.content_type or ""
        allowed_types = [
            "application/pdf",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "image/jpeg",
            "image/png",
            "image/gif",
            "image/bmp",
            "image/tiff"
        ]
        
        if not any(allowed in file_type.lower() for allowed in allowed_types):
            if not file.filename.endswith(('.pdf', '.docx', '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff')):
                raise HTTPException(
                    status_code=400,
                    detail="Unsupported file type. Supported: PDF, DOCX, JPEG, PNG, GIF, BMP, TIFF"
                )
        
        # Save file temporarily
        file_extension = Path(file.filename).suffix
        temp_file_path = os.path.join(settings.temp_dir, f"{file_id}{file_extension}")
        
        with open(temp_file_path, "wb") as f:
            f.write(file_content)
        
        try:
            # Extract text from file
            logger.info(f"Extracting text from file: {file.filename}")
            extracted_text = file_processor.extract_text(temp_file_path, file_type)
            
            # Log extracted text for debugging
            logger.info(f"Extracted text length: {len(extracted_text)} characters")
            logger.debug(f"Extracted text preview (first 500 chars): {extracted_text[:500]}")
            
            if not extracted_text.strip():
                raise HTTPException(
                    status_code=422,
                    detail="No text could be extracted from the document"
                )
            
            # Get text preview
            text_preview = file_processor.get_text_preview(extracted_text)
            
            # Parse schema if provided
            extraction_schema = []
            if schema:
                try:
                    schema_dict = json.loads(schema)
                    if isinstance(schema_dict, dict) and 'fields' in schema_dict:
                        extraction_schema = schema_dict['fields']
                    elif isinstance(schema_dict, list):
                        extraction_schema = schema_dict
                    else:
                        raise ValueError("Invalid schema format")
                except json.JSONDecodeError:
                    raise HTTPException(
                        status_code=400,
                        detail="Invalid JSON schema format"
                    )
            
            # If no schema provided, use default
            if not extraction_schema:
                extraction_schema = [
                    {"name": "Name", "type": "string", "required": True},
                    {"name": "Date", "type": "date", "required": False},
                    {"name": "Amount", "type": "currency", "required": False},
                ]
            
            # Extract structured data using LLM
            logger.info(f"Extracting structured data using LLM: {settings.llm_provider}")
            logger.info(f"Schema fields: {[f['name'] for f in extraction_schema]}")
            logger.info(f"Sending {len(extracted_text)} characters to LLM")
            
            try:
                extracted_data = llm_service.extract_structured_data(extracted_text, extraction_schema)
                logger.info(f"LLM extraction successful. Extracted data: {extracted_data}")
            except Exception as e:
                logger.error(f"LLM extraction failed: {e}", exc_info=True)
                raise HTTPException(
                    status_code=500,
                    detail=f"Failed to extract data from document: {str(e)}"
                )
            
            # Calculate confidence score
            confidence = llm_service.calculate_confidence(extracted_data, extraction_schema)
            
            processing_time = time.time() - start_time
            
            # Persist extracted content for later chat/QA
            save_document_data(
                file_id=file_id,
                text=extracted_text,
                extracted_data=extracted_data,
                metadata={"filename": file.filename, "file_type": file_type},
            )

            # Persist to MongoDB (if configured)
            await upsert_processed_document(
                file_id=file_id,
                text=extracted_text,
                extracted_data=extracted_data,
                metadata={"filename": file.filename, "file_type": file_type},
            )

            # Move file to upload directory for potential future use
            final_file_path = os.path.join(settings.upload_dir, f"{file_id}{file_extension}")
            os.rename(temp_file_path, final_file_path)
            
            return UploadResponse(
                success=True,
                file_id=file_id,
                filename=file.filename,
                file_type=file_type,
                text_preview=text_preview,
                extracted_data=extracted_data,
                confidence=confidence,
                processing_time=round(processing_time, 2)
            )
            
        finally:
            # Clean up temp file if it still exists
            if os.path.exists(temp_file_path):
                try:
                    os.remove(temp_file_path)
                except:
                    pass
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error processing file: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Error processing file: {str(e)}"
        )

