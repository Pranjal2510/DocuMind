"""LLM service for structured data extraction."""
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

logger = logging.getLogger(__name__)


class LLMService:
    """Service for interacting with LLM providers."""
    
    def __init__(
        self,
        provider: str = "openai",
        model: str = "gpt-4-turbo-preview",
        openai_api_key: Optional[str] = None,
        anthropic_api_key: Optional[str] = None,
        gemini_api_key: Optional[str] = None
    ):
        """Initialize LLM service.
        
        Args:
            provider: LLM provider ('openai', 'anthropic', or 'gemini')
            model: Model name to use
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
    
    def extract_structured_data(
        self,
        text: str,
        schema: List[Dict[str, Any]],
        max_retries: int = 3
    ) -> Dict[str, Any]:
        """Extract structured data from text using LLM.
        
        Args:
            text: Raw text content from document
            schema: List of field definitions
            max_retries: Maximum number of retry attempts
            
        Returns:
            Extracted structured data as dictionary
        """
        # Log what we're sending to LLM
        logger.info(f"Building extraction prompt for {len(text)} characters of text")
        logger.debug(f"Text sample (first 200 chars): {text[:200]}")
        
        prompt = self._build_extraction_prompt(text, schema)
        
        # Log prompt length (but not full content to avoid spam)
        logger.info(f"Prompt length: {len(prompt)} characters")
        
        for attempt in range(max_retries):
            try:
                logger.info(f"Calling LLM (attempt {attempt + 1}/{max_retries})...")
                if self.provider == "openai":
                    response = self._extract_with_openai(prompt)
                elif self.provider == "anthropic":
                    response = self._extract_with_anthropic(prompt)
                elif self.provider == "gemini":
                    response = self._extract_with_gemini(prompt)
                else:
                    raise ValueError(f"Unsupported provider: {self.provider}")
                
                logger.info(f"LLM response received (length: {len(response)} chars)")
                logger.debug(f"LLM response preview: {response[:300]}")
                
                # Parse JSON response
                extracted_data = json.loads(response)
                return extracted_data
                
            except json.JSONDecodeError as e:
                logger.warning(f"JSON decode error (attempt {attempt + 1}/{max_retries}): {e}")
                if attempt == max_retries - 1:
                    # Try to fix common JSON issues
                    try:
                        # Remove markdown code blocks if present
                        cleaned = response.strip()
                        if cleaned.startswith("```json"):
                            cleaned = cleaned[7:]
                        if cleaned.startswith("```"):
                            cleaned = cleaned[3:]
                        if cleaned.endswith("```"):
                            cleaned = cleaned[:-3]
                        extracted_data = json.loads(cleaned.strip())
                        return extracted_data
                    except:
                        raise ValueError(f"Failed to parse LLM response as JSON: {response[:200]}")
            except Exception as e:
                logger.error(f"LLM extraction error (attempt {attempt + 1}/{max_retries}): {e}")
                if attempt == max_retries - 1:
                    raise
        
        raise ValueError("Failed to extract data after maximum retries")
    
    def _build_extraction_prompt(self, text: str, schema: List[Dict[str, Any]]) -> str:
        """Build the extraction prompt for the LLM."""
        schema_description = self._format_schema(schema)
        
        # Truncate text if too long (to avoid token limits)
        # GPT-3.5-turbo has ~4096 token context, GPT-4 has ~8192+
        max_text_length = 12000 if "gpt-4" in self.model.lower() else 6000
        
        if len(text) > max_text_length:
            logger.warning(f"Text too long ({len(text)} chars), truncating to {max_text_length} chars")
            text = text[:max_text_length] + "\n\n[... text truncated ...]"
        
        prompt = f"""You are an expert at extracting structured data from unstructured documents.

Your task is to extract specific fields from the following document text and return them as a JSON object.

IMPORTANT: Extract data ONLY from the document text provided below. Do not make up or guess values. If a field is not found in the document, use null for optional fields.

SCHEMA:
{schema_description}

DOCUMENT TEXT:
{text}

INSTRUCTIONS:
1. Read the document text carefully
2. Extract ONLY the fields specified in the schema
3. Return a valid JSON object with field names matching the schema EXACTLY (case-sensitive)
4. Use null for missing optional fields
5. For dates, use ISO 8601 format (YYYY-MM-DD) if found, otherwise null
6. For numbers/currency, extract as numbers (not strings) if found, otherwise null
7. Be accurate - only extract information that is clearly present in the document text
8. Return ONLY valid JSON, no markdown code blocks, no explanations, no additional text

Return the extracted data as a JSON object:"""
        
        return prompt

    def answer_question(
        self,
        text: str,
        question: str,
        extracted_data: Optional[Dict[str, Any]] = None,
    ) -> str:
        """Answer a question based on document text and extracted data."""
        context_parts = [
            "You are a helpful assistant that answers questions based strictly on the provided document content.",
            "If the answer is not present, respond with: \"I couldn't find that in the document.\"",
        ]

        if extracted_data:
            context_parts.append("Here is structured data extracted from the document:")
            context_parts.append(json.dumps(extracted_data, indent=2))

        # Truncate text to stay within context limits
        max_text_length = 12000 if "gpt-4" in self.model.lower() else 6000
        doc_text = text
        if len(doc_text) > max_text_length:
            doc_text = doc_text[:max_text_length] + "\n\n[... text truncated ...]"

        context_parts.append("Document text:")
        context_parts.append(doc_text)

        prompt = "\n\n".join(context_parts) + f"\n\nQuestion: {question}\nAnswer:"

        try:
            logger.info(f"Running QA on document (text length: {len(doc_text)})")
            if self.provider == "openai":
                response = self._extract_with_openai(prompt)
            elif self.provider == "anthropic":
                response = self._extract_with_anthropic(prompt)
            elif self.provider == "gemini":
                response = self._extract_with_gemini(prompt)
            else:
                raise ValueError(f"Unsupported provider: {self.provider}")

            logger.info("QA response received")
            return response.strip()
        except Exception as e:
            logger.error(f"QA failed: {e}", exc_info=True)
            raise ValueError(f"Failed to answer question: {str(e)}")
    
    def _format_schema(self, schema: List[Dict[str, Any]]) -> str:
        """Format schema for prompt."""
        lines = []
        for field in schema:
            field_type = field.get('type', 'string')
            required = field.get('required', False)
            description = field.get('description', '')
            
            line = f"- {field['name']} ({field_type})"
            if required:
                line += " [REQUIRED]"
            if description:
                line += f": {description}"
            lines.append(line)
        
        return '\n'.join(lines)
    
    def _extract_with_openai(self, prompt: str) -> str:
        """Extract data using OpenAI API."""
        try:
            logger.info(f"Calling OpenAI API with model: {self.model}")
            
            # Check if API key is set
            if not hasattr(self.client, 'api_key') or not self.client.api_key:
                raise ValueError("OpenAI API key is not configured. Please set OPENAI_API_KEY in .env file")
            
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {
                        "role": "system",
                        "content": "You are a data extraction assistant. Extract ONLY the fields specified in the schema from the provided document text. Return valid JSON only, no explanations or markdown."
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                temperature=0.1,  # Low temperature for consistent extraction
                response_format={"type": "json_object"} if "gpt-4" in self.model.lower() or "turbo" in self.model.lower() else None
            )
            
            content = response.choices[0].message.content
            logger.info(f"OpenAI API call successful. Response length: {len(content)}")
            return content
        except Exception as e:
            logger.error(f"OpenAI API error: {e}", exc_info=True)
            raise ValueError(f"OpenAI API call failed: {str(e)}. Make sure OPENAI_API_KEY is set correctly.")
    
    def _extract_with_anthropic(self, prompt: str) -> str:
        """Extract data using Anthropic API."""
        response = self.client.messages.create(
            model=self.model,
            max_tokens=4096,
            temperature=0.1,
            messages=[
                {
                    "role": "user",
                    "content": prompt
                }
            ]
        )
        
        return response.content[0].text
    
    def _extract_with_gemini(self, prompt: str) -> str:
        """Extract data using Google Gemini API."""
        try:
            logger.info(f"Calling Gemini API with model: {self.model}")
            
            # Configure generation settings for structured output
            generation_config = {
                "temperature": 0.1,  # Low temperature for consistent extraction
                "max_output_tokens": 4096,
            }
            
            # Build the full prompt with system instructions
            full_prompt = """You are a data extraction assistant. Extract ONLY the fields specified in the schema from the provided document text. Return valid JSON only, no explanations or markdown.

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
            
            logger.info(f"Gemini API call successful. Response length: {len(text)}")
            return text.strip()
            
        except Exception as e:
            logger.error(f"Gemini API error: {e}", exc_info=True)
            raise ValueError(f"Gemini API call failed: {str(e)}. Make sure GEMINI_API_KEY is set correctly.")
    
    def calculate_confidence(self, extracted_data: Dict[str, Any], schema: List[Dict[str, Any]]) -> float:
        """Calculate confidence score for extracted data.
        
        Args:
            extracted_data: Extracted data dictionary
            schema: Original schema
            
        Returns:
            Confidence score between 0 and 1
        """
        if not extracted_data:
            return 0.0
        
        required_fields = [f['name'] for f in schema if f.get('required', False)]
        total_fields = len(schema)
        extracted_fields = len([k for k in extracted_data.keys() if extracted_data[k] is not None])
        
        # Base score: percentage of fields extracted
        base_score = extracted_fields / total_fields if total_fields > 0 else 0
        
        # Penalty for missing required fields
        missing_required = sum(1 for field in required_fields if extracted_data.get(field) is None)
        penalty = missing_required / len(required_fields) if required_fields else 0
        
        confidence = max(0.0, min(1.0, base_score - (penalty * 0.5)))
        return round(confidence, 2)

