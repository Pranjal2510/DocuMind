"""
AI Extraction API Endpoint.

POST /api/ai/extract
- Takes raw_text and schema
- Uses LLM to extract structured data
- Returns extracted JSON with confidence scores
"""
import logging
from datetime import datetime
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Dict, Any, Optional, List

from src.services.llm_extraction import llm_extraction_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ai", tags=["ai"])


# ============================================
# Request/Response Models
# ============================================

class SchemaField(BaseModel):
    """A field definition in the extraction schema."""
    name: str = Field(..., description="Field name (e.g., 'invoice_number')")
    type: str = Field(default="string", description="Field type: string, number, date, boolean, email, phone, currency")
    description: str = Field(default="", description="Description of what this field represents")
    required: bool = Field(default=False, description="Whether this field is required")


class ExtractionSchema(BaseModel):
    """Schema defining fields to extract."""
    fields: List[SchemaField] = Field(..., description="List of fields to extract")


class AIExtractRequest(BaseModel):
    """Request body for AI extraction."""
    document_id: str = Field(..., description="Document ID from OCR extraction")
    raw_text: str = Field(..., description="Raw text extracted from document via OCR")
    extraction_schema: ExtractionSchema = Field(
        ..., 
        alias="schema",
        description="Schema defining fields to extract"
    )
    
    class Config:
        populate_by_name = True


class AIExtractResponse(BaseModel):
    """Response from AI extraction."""
    document_id: str
    extracted_json: Dict[str, Any]
    confidence: Dict[str, float]
    overall_confidence: float
    extracted_at: str


class ReaskFieldRequest(BaseModel):
    """Request to re-extract a single field."""
    document_id: str
    raw_text: str
    field_name: str
    field_type: str = "string"
    field_description: str = ""
    previous_value: Optional[Any] = None


class ReaskFieldResponse(BaseModel):
    """Response from field re-extraction."""
    field_name: str
    value: Any
    confidence: float


# ============================================
# Endpoints
# ============================================

@router.post("/extract", response_model=AIExtractResponse)
async def extract_with_ai(request: AIExtractRequest):
    """
    Extract structured data from text using AI.
    
    Takes the raw OCR text and a schema defining the fields to extract,
    then uses an LLM to extract the data in a structured JSON format.
    
    Args:
        document_id: The document ID from the OCR step
        raw_text: The full text extracted from the document
        schema: Schema defining fields to extract
    
    Returns:
        extracted_json: The structured data extracted from the document
        confidence: Per-field confidence scores (0.0 - 1.0)
        overall_confidence: Average confidence across all fields
    """
    # Validate input
    if not request.raw_text.strip():
        raise HTTPException(
            status_code=400,
            detail="raw_text cannot be empty"
        )
    
    if not request.extraction_schema.fields:
        raise HTTPException(
            status_code=400,
            detail="schema must contain at least one field"
        )
    
    # Convert schema to dict format expected by LLM service
    schema_dict = {
        "fields": [
            {
                "name": field.name,
                "type": field.type,
                "description": field.description,
                "required": field.required
            }
            for field in request.extraction_schema.fields
        ]
    }
    
    try:
        logger.info(f"Starting AI extraction for document: {request.document_id}")
        
        # Call LLM extraction service
        result = llm_extraction_service.extract(
            raw_text=request.raw_text,
            extraction_schema=schema_dict
        )
        
        # Calculate overall confidence
        confidence_values = list(result["confidence"].values())
        overall_confidence = sum(confidence_values) / max(len(confidence_values), 1)
        
        logger.info(f"AI extraction completed with overall confidence: {overall_confidence:.2f}")
        
        return AIExtractResponse(
            document_id=request.document_id,
            extracted_json=result["extracted_json"],
            confidence=result["confidence"],
            overall_confidence=round(overall_confidence, 3),
            extracted_at=datetime.utcnow().isoformat()
        )
        
    except ValueError as e:
        logger.error(f"AI extraction validation error: {e}")
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        logger.error(f"AI extraction failed: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"AI extraction failed: {str(e)}"
        )


@router.post("/reask", response_model=ReaskFieldResponse)
async def reask_field(request: ReaskFieldRequest):
    """
    Re-extract a single field with more focused attention.
    
    Use this when:
    - Confidence for a field is low
    - User requests re-extraction
    - Initial extraction seems incorrect
    """
    if not request.raw_text.strip():
        raise HTTPException(
            status_code=400,
            detail="raw_text cannot be empty"
        )
    
    try:
        logger.info(f"Re-asking for field: {request.field_name}")
        
        result = llm_extraction_service.reask_field(
            raw_text=request.raw_text,
            field_name=request.field_name,
            field_type=request.field_type,
            field_description=request.field_description,
            previous_value=request.previous_value
        )
        
        return ReaskFieldResponse(
            field_name=request.field_name,
            value=result["value"],
            confidence=result["confidence"]
        )
        
    except Exception as e:
        logger.error(f"Re-ask failed: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Re-extraction failed: {str(e)}"
        )


@router.get("/health")
async def ai_health_check():
    """Check if AI extraction service is available."""
    return {
        "status": "ok",
        "provider": llm_extraction_service.provider,
        "model": llm_extraction_service.model
    }
