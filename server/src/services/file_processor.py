"""File processing service for extracting text from various file formats."""
import os
import tempfile
from pathlib import Path
from typing import Optional
import PyPDF2
from docx import Document
from PIL import Image
import logging

# Optional imports for OCR
try:
    import pytesseract
    HAS_TESSERACT = True
except ImportError:
    HAS_TESSERACT = False
    logging.warning("pytesseract not installed. OCR features will be limited.")

try:
    from pdf2image import convert_from_path
    HAS_PDF2IMAGE = True
except ImportError:
    HAS_PDF2IMAGE = False
    logging.warning("pdf2image not installed. PDF OCR will be unavailable.")

logger = logging.getLogger(__name__)


class FileProcessor:
    """Handles text extraction from various file formats."""
    
    def __init__(self, tesseract_cmd: Optional[str] = None):
        """Initialize file processor.
        
        Args:
            tesseract_cmd: Path to tesseract executable (for OCR)
        """
        if tesseract_cmd and HAS_TESSERACT:
            pytesseract.pytesseract.tesseract_cmd = tesseract_cmd
        elif tesseract_cmd and not HAS_TESSERACT:
            logger.warning("Tesseract command provided but pytesseract is not installed. OCR features will be unavailable.")
    
    def extract_text(self, file_path: str, file_type: str) -> str:
        """Extract text from a file.
        
        Args:
            file_path: Path to the file
            file_type: MIME type or file extension
            
        Returns:
            Extracted text content
        """
        file_type_lower = file_type.lower()
        
        if 'pdf' in file_type_lower:
            return self._extract_from_pdf(file_path)
        elif 'word' in file_type_lower or file_path.endswith('.docx'):
            return self._extract_from_docx(file_path)
        elif any(img_type in file_type_lower for img_type in ['image', 'jpeg', 'jpg', 'png', 'gif', 'bmp', 'tiff']):
            return self._extract_from_image(file_path)
        else:
            raise ValueError(f"Unsupported file type: {file_type}")
    
    def _extract_from_pdf(self, file_path: str) -> str:
        """Extract text from PDF file."""
        try:
            # Try text extraction first
            text_content = []
            with open(file_path, 'rb') as file:
                pdf_reader = PyPDF2.PdfReader(file)
                for page in pdf_reader.pages:
                    text = page.extract_text()
                    if text.strip():
                        text_content.append(text)
            
            extracted_text = '\n\n'.join(text_content)
            
            # If no text found, try OCR
            if not extracted_text.strip():
                logger.info("No text found in PDF, attempting OCR...")
                extracted_text = self._extract_from_pdf_ocr(file_path)
            
            return extracted_text
        except Exception as e:
            logger.error(f"Error extracting text from PDF: {e}")
            raise
    
    def _extract_from_pdf_ocr(self, file_path: str) -> str:
        """Extract text from PDF using OCR."""
        if not HAS_PDF2IMAGE or not HAS_TESSERACT:
            raise ValueError("OCR libraries not installed. Install pdf2image and pytesseract for OCR support.")
        
        try:
            # Convert PDF pages to images
            images = convert_from_path(file_path)
            text_content = []
            
            for image in images:
                text = pytesseract.image_to_string(image)
                if text.strip():
                    text_content.append(text)
            
            return '\n\n'.join(text_content)
        except Exception as e:
            logger.error(f"Error in PDF OCR: {e}")
            raise ValueError(f"Failed to extract text from PDF: {str(e)}")
    
    def _extract_from_docx(self, file_path: str) -> str:
        """Extract text from DOCX file."""
        try:
            doc = Document(file_path)
            paragraphs = [para.text for para in doc.paragraphs if para.text.strip()]
            return '\n\n'.join(paragraphs)
        except Exception as e:
            logger.error(f"Error extracting text from DOCX: {e}")
            raise ValueError(f"Failed to extract text from DOCX: {str(e)}")
    
    def _extract_from_image(self, file_path: str) -> str:
        """Extract text from image using OCR."""
        if not HAS_TESSERACT:
            raise ValueError("pytesseract not installed. Install pytesseract and Tesseract OCR for image processing.")
        
        try:
            image = Image.open(file_path)
            text = pytesseract.image_to_string(image)
            return text
        except Exception as e:
            logger.error(f"Error extracting text from image: {e}")
            raise ValueError(f"Failed to extract text from image: {str(e)}")
    
    def get_text_preview(self, text: str, max_length: int = 500) -> str:
        """Get a preview of the extracted text.
        
        Args:
            text: Full text content
            max_length: Maximum length of preview
            
        Returns:
            Text preview
        """
        if len(text) <= max_length:
            return text
        return text[:max_length] + "..."

