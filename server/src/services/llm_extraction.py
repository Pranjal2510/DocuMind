"""
LLM Extraction Service for structured data extraction.

Takes raw OCR text and a schema, uses an LLM to extract structured JSON data.

Flow:
1. Receive raw text + extraction schema
2. Construct a strict prompt for the LLM
3. Call LLM API (OpenAI, Anthropic, or Gemini)
4. Parse and validate JSON response
5. Return structured data with confidence scores
"""
import json
import logging
from typing import Dict, Any, Optional, List

# LLM SDK imports (optional - only load what's needed)
try:
    from openai import OpenAI
except ImportError:
    OpenAI = None

try:
    import anthropic
except ImportError:
    anthropic = None

try:
    import google.generativeai as genai
except ImportError:
    genai = None

from src.config import settings

logger = logging.getLogger(__name__)


class LLMExtractionService:
    """
    Service for extracting structured data from text using LLMs.
    
    Supports OpenAI (GPT), Anthropic (Claude), and Google (Gemini) models.
    """
    
    def __init__(
        self,
        provider: str = "openai",
        model: str = "gpt-3.5-turbo",
        openai_api_key: Optional[str] = None,
        anthropic_api_key: Optional[str] = None,
        gemini_api_key: Optional[str] = None
    ):
        """
        Initialize the LLM extraction service.
        
        Args:
            provider: LLM provider ('openai', 'anthropic', or 'gemini')
            model: Model name
            openai_api_key: OpenAI API key
            anthropic_api_key: Anthropic API key
            gemini_api_key: Google Gemini API key
        """
        self.provider = provider.lower()
        self.model = model
        
        if self.provider == "openai":
            if OpenAI is None:
                raise ImportError("OpenAI package not installed. Run: pip install openai")
            if not openai_api_key:
                raise ValueError("OpenAI API key is required")
            self.client = OpenAI(api_key=openai_api_key)
        elif self.provider == "anthropic":
            if anthropic is None:
                raise ImportError("Anthropic package not installed. Run: pip install anthropic")
            if not anthropic_api_key:
                raise ValueError("Anthropic API key is required")
            self.client = anthropic.Anthropic(api_key=anthropic_api_key)
        elif self.provider == "gemini":
            if genai is None:
                raise ImportError("Google Generative AI package not installed. Run: pip install google-generativeai")
            if not gemini_api_key:
                raise ValueError("Gemini API key is required")
            genai.configure(api_key=gemini_api_key)
            self.client = genai.GenerativeModel(model)
        else:
            raise ValueError(f"Unsupported provider: {provider}. Supported: openai, anthropic, gemini")
        
        logger.info(f"LLM Extraction Service initialized with {provider}/{model}")
    
    def extract(
        self,
        raw_text: str,
        extraction_schema: Dict[str, Any],
        max_retries: int = 3
    ) -> Dict[str, Any]:
        """
        Extract structured data from text based on schema.
        
        Args:
            raw_text: The raw OCR text from the document
            extraction_schema: Schema defining fields to extract
                Format: {
                    "fields": [
                        {"name": "invoice_number", "type": "string", "description": "Invoice ID"},
                        {"name": "total_amount", "type": "number", "description": "Total invoice amount"},
                        {"name": "date", "type": "date", "description": "Invoice date"}
                    ]
                }
            max_retries: Number of retry attempts for failed extractions
            
        Returns:
            {
                "extracted_json": {...},  # The extracted data
                "confidence": {...},       # Per-field confidence scores
                "raw_response": "..."      # Original LLM response (for debugging)
            }
        """
        # Build the extraction prompt
        prompt = self._build_extraction_prompt(raw_text, extraction_schema)
        
        logger.info(f"Extracting {len(extraction_schema.get('fields', []))} fields from {len(raw_text)} chars of text")
        
        # Attempt extraction with retries
        for attempt in range(max_retries):
            try:
                logger.info(f"Extraction attempt {attempt + 1}/{max_retries}")
                
                if self.provider == "openai":
                    response = self._call_openai(prompt)
                elif self.provider == "anthropic":
                    response = self._call_anthropic(prompt)
                elif self.provider == "gemini":
                    response = self._call_gemini(prompt)
                else:
                    raise ValueError(f"Unsupported provider: {self.provider}")
                
                # Parse the JSON response
                extracted_data = self._parse_response(response)
                
                # Calculate confidence scores
                confidence = self._calculate_confidence(extracted_data, extraction_schema)
                
                logger.info(f"Extraction successful with average confidence: {sum(confidence.values()) / max(len(confidence), 1):.2f}")
                
                return {
                    "extracted_json": extracted_data,
                    "confidence": confidence,
                    "raw_response": response
                }
                
            except json.JSONDecodeError as e:
                logger.warning(f"Attempt {attempt + 1} failed: Invalid JSON - {e}")
                if attempt == max_retries - 1:
                    raise ValueError(f"LLM returned invalid JSON after {max_retries} attempts: {str(e)}")
            except Exception as e:
                logger.error(f"Attempt {attempt + 1} failed: {e}")
                if attempt == max_retries - 1:
                    raise
        
        raise RuntimeError("Extraction failed after all retries")
    
    def _build_extraction_prompt(self, raw_text: str, schema: Dict[str, Any]) -> str:
        """
        Build a strict prompt for structured extraction.
        
        The prompt instructs the LLM to:
        1. ONLY extract fields defined in the schema
        2. Return ONLY valid JSON (no markdown, no explanation)
        3. Use null for fields that cannot be found
        """
        fields = schema.get("fields", [])
        
        # Build field descriptions
        field_descriptions = []
        for field in fields:
            name = field.get("name", "unknown")
            field_type = field.get("type", "string")
            description = field.get("description", "")
            required = field.get("required", False)
            
            req_marker = "(required)" if required else "(optional)"
            field_descriptions.append(f'  - "{name}": {field_type} {req_marker} - {description}')
        
        fields_text = "\n".join(field_descriptions)
        
        # Build the prompt
        prompt = f"""You are a document data extraction assistant. Your task is to extract specific fields from the given document text.

CRITICAL RULES:
1. Return ONLY valid JSON - no markdown code blocks, no explanations, no additional text
2. Extract ONLY the fields listed below - do not add any extra fields
3. If a field cannot be found in the text, set its value to null
4. For dates, use ISO format (YYYY-MM-DD) when possible
5. For numbers/currency, extract only the numeric value (no currency symbols)
6. Be precise - extract exactly what's in the document

FIELDS TO EXTRACT:
{fields_text}

DOCUMENT TEXT:
---
{raw_text}
---

Now extract the data and return ONLY a valid JSON object with the specified fields. No other text."""

        return prompt
    
    def _call_openai(self, prompt: str) -> str:
        """Call OpenAI API for extraction."""
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {
                        "role": "system",
                        "content": "You are a precise document data extraction assistant. You always return valid JSON only, with no additional text or formatting."
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                temperature=0.1,  # Low temperature for consistent, precise extraction
                max_tokens=2000,
                response_format={"type": "json_object"}  # Force JSON response
            )
            
            return response.choices[0].message.content.strip()
            
        except Exception as e:
            logger.error(f"OpenAI API call failed: {e}")
            raise
    
    def _call_anthropic(self, prompt: str) -> str:
        """Call Anthropic API for extraction."""
        try:
            response = self.client.messages.create(
                model=self.model,
                max_tokens=2000,
                messages=[
                    {
                        "role": "user",
                        "content": prompt
                    }
                ]
            )
            
            # Extract text from response
            text = response.content[0].text.strip()
            
            # Clean up any markdown formatting that might have slipped through
            if text.startswith("```json"):
                text = text[7:]
            if text.startswith("```"):
                text = text[3:]
            if text.endswith("```"):
                text = text[:-3]
            
            return text.strip()
            
        except Exception as e:
            logger.error(f"Anthropic API call failed: {e}")
            raise
    
    def _call_gemini(self, prompt: str) -> str:
        """Call Google Gemini API for extraction."""
        try:
            # Configure generation settings for structured output
            generation_config = {
                "temperature": 0.1,  # Low temperature for consistent extraction
                "max_output_tokens": 2000,
            }
            
            # Build the full prompt with system instructions
            full_prompt = """You are a precise document data extraction assistant. You always return valid JSON only, with no additional text or formatting.

""" + prompt
            
            response = self.client.generate_content(
                full_prompt,
                generation_config=generation_config
            )
            
            # Extract text from response
            text = response.text.strip()
            
            # Clean up any markdown formatting that might have slipped through
            if text.startswith("```json"):
                text = text[7:]
            if text.startswith("```"):
                text = text[3:]
            if text.endswith("```"):
                text = text[:-3]
            
            return text.strip()
            
        except Exception as e:
            logger.error(f"Gemini API call failed: {e}")
            raise
    
    def _parse_response(self, response: str) -> Dict[str, Any]:
        """
        Parse and validate the LLM response.
        
        Args:
            response: Raw LLM response string
            
        Returns:
            Parsed JSON data
            
        Raises:
            json.JSONDecodeError: If response is not valid JSON
        """
        # Clean the response
        response = response.strip()
        
        # Remove any markdown code blocks
        if response.startswith("```json"):
            response = response[7:]
        if response.startswith("```"):
            response = response[3:]
        if response.endswith("```"):
            response = response[:-3]
        
        response = response.strip()
        
        # Parse JSON
        return json.loads(response)
    
    def _calculate_confidence(
        self,
        extracted_data: Dict[str, Any],
        schema: Dict[str, Any]
    ) -> Dict[str, float]:
        """
        Calculate per-field confidence scores.
        
        Confidence is based on:
        - Whether the field was found (vs null)
        - Whether the value type matches expected type
        - Length/complexity of extracted value
        
        Args:
            extracted_data: The extracted JSON data
            schema: The extraction schema
            
        Returns:
            Dictionary of field_name -> confidence (0.0 to 1.0)
        """
        confidence = {}
        fields = schema.get("fields", [])
        
        for field in fields:
            name = field.get("name", "")
            expected_type = field.get("type", "string")
            value = extracted_data.get(name)
            
            if value is None:
                # Field not found - low confidence
                confidence[name] = 0.3
            else:
                # Base confidence for having a value
                score = 0.7
                
                # Type matching bonus
                if expected_type == "string" and isinstance(value, str):
                    score += 0.2
                    # Bonus for non-empty string
                    if len(value.strip()) > 0:
                        score += 0.1
                elif expected_type == "number" and isinstance(value, (int, float)):
                    score += 0.3
                elif expected_type == "currency" and isinstance(value, (int, float)):
                    score += 0.3
                elif expected_type == "date" and isinstance(value, str):
                    # Check for date-like format
                    if len(value) >= 8 and any(c.isdigit() for c in value):
                        score += 0.3
                elif expected_type == "boolean" and isinstance(value, bool):
                    score += 0.3
                elif expected_type == "email" and isinstance(value, str) and "@" in value:
                    score += 0.3
                elif expected_type == "phone" and isinstance(value, str):
                    # Check for phone-like format (has digits)
                    digit_count = sum(c.isdigit() for c in value)
                    if digit_count >= 7:
                        score += 0.3
                
                confidence[name] = min(score, 1.0)
        
        return confidence
    
    def reask_field(
        self,
        raw_text: str,
        field_name: str,
        field_type: str,
        field_description: str,
        previous_value: Any = None
    ) -> Dict[str, Any]:
        """
        Re-extract a single field with more focused attention.
        
        Useful when confidence is low or user requests re-extraction.
        
        Args:
            raw_text: The document text
            field_name: Name of the field to extract
            field_type: Expected type of the field
            field_description: Description of what to extract
            previous_value: The previous extracted value (for context)
            
        Returns:
            {"value": ..., "confidence": ...}
        """
        prompt = f"""You are a document data extraction assistant. Your task is to carefully extract ONE specific field from the document.

FIELD TO EXTRACT:
- Name: "{field_name}"
- Type: {field_type}
- Description: {field_description}
{f'- Previous extraction (may be incorrect): {previous_value}' if previous_value else ''}

RULES:
1. Return ONLY valid JSON with a single key "{field_name}"
2. If the field cannot be found, return {{"{field_name}": null}}
3. Look very carefully throughout the entire document
4. For dates, use ISO format (YYYY-MM-DD)
5. For numbers, extract only the numeric value

DOCUMENT TEXT:
---
{raw_text}
---

Extract the field and return ONLY valid JSON. No other text."""

        try:
            if self.provider == "openai":
                response = self._call_openai(prompt)
            else:
                response = self._call_anthropic(prompt)
            
            data = self._parse_response(response)
            value = data.get(field_name)
            
            # Calculate confidence for single field
            confidence = 0.9 if value is not None else 0.2
            
            return {
                "value": value,
                "confidence": confidence
            }
            
        except Exception as e:
            logger.error(f"Re-extraction failed for field {field_name}: {e}")
            return {
                "value": None,
                "confidence": 0.0
            }


# Global instance for easy import
llm_extraction_service = LLMExtractionService(
    provider=settings.llm_provider,
    model=settings.llm_model,
    openai_api_key=settings.openai_api_key,
    anthropic_api_key=settings.anthropic_api_key,
    gemini_api_key=settings.gemini_api_key
)
