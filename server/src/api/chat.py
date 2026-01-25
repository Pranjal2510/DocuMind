"""Chat endpoint for querying processed documents."""
import logging
from typing import Optional, Dict, Any
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from src.services.memory_store import get_document_data
from src.services.llm_service import LLMService
from src.config import settings
from src.db.repositories.processed_docs import get_processed_document

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/chat", tags=["chat"])

# Initialize LLM service (re-use same provider/model)
llm_service = LLMService(
    provider=settings.llm_provider,
    model=settings.llm_model,
    openai_api_key=settings.openai_api_key,
    anthropic_api_key=settings.anthropic_api_key,
    gemini_api_key=settings.gemini_api_key,
)


class ChatRequest(BaseModel):
    file_id: str = Field(..., description="ID of the processed file to query")
    question: str = Field(..., description="User question about the document")


class ChatResponse(BaseModel):
    answer: str
    file_id: str
    used_text_chars: int
    has_extracted_data: bool


@router.post("", response_model=ChatResponse)
async def chat_with_document(payload: ChatRequest):
    """Query a processed document by file_id and get an AI-generated answer."""
    # Prefer MongoDB (persistent), fallback to in-memory (dev)
    doc = await get_processed_document(payload.file_id)
    if not doc:
        doc = get_document_data(payload.file_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found. Please process it first.")

    text: str = doc.get("text", "")
    extracted_data: Optional[Dict[str, Any]] = doc.get("extracted_data", {})

    if not text:
        raise HTTPException(status_code=400, detail="No text available for this document.")

    try:
        answer = llm_service.answer_question(text=text, question=payload.question, extracted_data=extracted_data)
        return ChatResponse(
            answer=answer,
            file_id=payload.file_id,
            used_text_chars=len(text),
            has_extracted_data=bool(extracted_data),
        )
    except Exception as e:
        logger.error(f"Chat failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to answer question: {str(e)}")

