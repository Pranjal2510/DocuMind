"""Pydantic models for request/response validation."""
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
from datetime import datetime


class SchemaField(BaseModel):
    """Schema field definition."""
    name: str = Field(..., description="Field name")
    type: str = Field(..., description="Field type (string, number, date, currency, etc.)")
    required: bool = Field(default=False, description="Whether field is required")
    description: Optional[str] = Field(None, description="Field description")


class ExtractionSchema(BaseModel):
    """Schema for data extraction."""
    fields: List[SchemaField] = Field(..., description="List of fields to extract")


class UploadResponse(BaseModel):
    """Response model for upload endpoint."""
    success: bool
    file_id: str
    filename: str
    file_type: str
    text_preview: str = Field(..., description="Preview of extracted text (first 500 chars)")
    extracted_data: Dict[str, Any] = Field(..., description="Extracted structured data")
    confidence: Optional[float] = Field(None, description="Confidence score (0-1)")
    processing_time: float = Field(..., description="Processing time in seconds")
    timestamp: datetime = Field(default_factory=datetime.now)


class ErrorResponse(BaseModel):
    """Error response model."""
    error: str
    detail: Optional[str] = None
    code: Optional[str] = None

