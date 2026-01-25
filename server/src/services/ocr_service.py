"""
OCR Service for extracting text from documents.

Supports:
- Images (PNG, JPG, JPEG, BMP, TIFF, GIF)
- PDFs (via pdf2image conversion + OCR)

Uses Tesseract OCR as the extraction engine.
"""
import os
import re
import tempfile
import logging
from typing import Optional, Tuple
from pathlib import Path

# Image processing
from PIL import Image

# Optional OCR dependencies
try:
    import pytesseract
    HAS_TESSERACT = True
except ImportError:
    HAS_TESSERACT = False

try:
    from pdf2image import convert_from_path, convert_from_bytes
    HAS_PDF2IMAGE = True
except ImportError:
    HAS_PDF2IMAGE = False

from src.config import settings

logger = logging.getLogger(__name__)


class OCRService:
    """
    Service for extracting text from images and PDFs using Tesseract OCR.
    
    Flow:
    1. Detect file type (image vs PDF)
    2. For images: direct OCR
    3. For PDFs: convert pages to images, then OCR each page
    4. Clean and normalize extracted text
    """
    
    def __init__(self, tesseract_cmd: Optional[str] = None):
        """
        Initialize OCR service.
        
        Args:
            tesseract_cmd: Path to tesseract executable. If None, uses system default.
        """
        self.tesseract_available = HAS_TESSERACT
        self.pdf2image_available = HAS_PDF2IMAGE
        
        if tesseract_cmd and HAS_TESSERACT:
            pytesseract.pytesseract.tesseract_cmd = tesseract_cmd
        
        if not HAS_TESSERACT:
            logger.warning("pytesseract not installed. OCR will not be available.")
        if not HAS_PDF2IMAGE:
            logger.warning("pdf2image not installed. PDF OCR will not be available.")
    
    def extract_text(self, file_path: str, file_type: Optional[str] = None) -> Tuple[str, str]:
        """
        Extract text from a file (auto-detects type).
        
        Args:
            file_path: Path to the file
            file_type: MIME type or file extension (optional, auto-detected if not provided)
            
        Returns:
            Tuple of (full_text, preview_text)
            
        Raises:
            ValueError: If file type is not supported
            RuntimeError: If OCR dependencies are not available
        """
        if not os.path.exists(file_path):
            raise FileNotFoundError(f"File not found: {file_path}")
        
        # Auto-detect file type if not provided
        if not file_type:
            file_type = self._detect_file_type(file_path)
        
        file_type_lower = file_type.lower()
        
        # Route to appropriate extraction method
        if 'pdf' in file_type_lower or file_path.lower().endswith('.pdf'):
            raw_text = self._extract_from_pdf(file_path)
        elif any(img_type in file_type_lower for img_type in ['image', 'jpeg', 'jpg', 'png', 'gif', 'bmp', 'tiff']):
            raw_text = self._extract_from_image(file_path)
        elif file_path.lower().endswith(('.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff')):
            raw_text = self._extract_from_image(file_path)
        else:
            raise ValueError(f"Unsupported file type: {file_type}")
        
        # Clean and normalize text
        cleaned_text = self._clean_text(raw_text)
        preview_text = self._get_preview(cleaned_text, max_chars=1000)
        
        return cleaned_text, preview_text
    
    def extract_text_from_image(self, file_path: str) -> str:
        """
        Extract text from an image file.
        
        Args:
            file_path: Path to the image file
            
        Returns:
            Extracted text
        """
        return self._extract_from_image(file_path)
    
    def extract_text_from_pdf(self, file_path: str) -> str:
        """
        Extract text from a PDF file.
        
        Args:
            file_path: Path to the PDF file
            
        Returns:
            Extracted text from all pages
        """
        return self._extract_from_pdf(file_path)
    
    def _detect_file_type(self, file_path: str) -> str:
        """Detect file type based on extension."""
        ext = Path(file_path).suffix.lower()
        type_map = {
            '.pdf': 'application/pdf',
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.gif': 'image/gif',
            '.bmp': 'image/bmp',
            '.tiff': 'image/tiff',
            '.tif': 'image/tiff',
        }
        return type_map.get(ext, 'unknown')
    
    def _extract_from_image(self, file_path: str) -> str:
        """
        Extract text from image using Tesseract OCR.
        
        Args:
            file_path: Path to the image file
            
        Returns:
            Extracted text
        """
        if not self.tesseract_available:
            raise RuntimeError("pytesseract is not installed. Please install it with: pip install pytesseract")
        
        try:
            logger.info(f"Extracting text from image: {file_path}")
            
            # Open image with Pillow
            image = Image.open(file_path)
            
            # Convert to RGB if necessary (handles RGBA, grayscale, etc.)
            if image.mode not in ('L', 'RGB'):
                image = image.convert('RGB')
            
            # Perform OCR with Tesseract
            # Using config for better accuracy
            custom_config = r'--oem 3 --psm 6'
            text = pytesseract.image_to_string(image, config=custom_config)
            
            logger.info(f"Extracted {len(text)} characters from image")
            return text
            
        except Exception as e:
            logger.error(f"Error extracting text from image: {e}", exc_info=True)
            raise RuntimeError(f"Failed to extract text from image: {str(e)}")
    
    def _extract_from_pdf(self, file_path: str) -> str:
        """
        Extract text from PDF.
        
        First tries PyPDF2 for text-based PDFs (fast, no dependencies).
        Falls back to OCR via pdf2image + Tesseract for scanned PDFs.
        
        Args:
            file_path: Path to the PDF file
            
        Returns:
            Extracted text from all pages
        """
        try:
            logger.info(f"Extracting text from PDF: {file_path}")
            
            # First, try PyPDF2 for text-based PDFs (fast, no Poppler needed)
            import PyPDF2
            
            text_content = []
            with open(file_path, 'rb') as file:
                pdf_reader = PyPDF2.PdfReader(file)
                for i, page in enumerate(pdf_reader.pages):
                    text = page.extract_text()
                    if text and text.strip():
                        text_content.append(f"--- Page {i + 1} ---\n{text}")
            
            extracted_text = "\n\n".join(text_content)
            
            # If we got meaningful text, return it
            if extracted_text.strip() and len(extracted_text.strip()) > 50:
                logger.info(f"Extracted {len(extracted_text)} characters from PDF using PyPDF2")
                return extracted_text
            
            # Otherwise, try OCR (requires Poppler)
            logger.info("PyPDF2 extraction yielded little text, attempting OCR...")
            
            if not self.pdf2image_available:
                if extracted_text.strip():
                    # Return whatever we got from PyPDF2
                    logger.warning("pdf2image not available, returning partial PyPDF2 text")
                    return extracted_text
                raise RuntimeError("pdf2image is not installed and PyPDF2 couldn't extract text. This may be a scanned PDF. Please install Poppler: https://github.com/osber/poppler/releases")
            
            if not self.tesseract_available:
                if extracted_text.strip():
                    return extracted_text
                raise RuntimeError("pytesseract is not installed. Please install it with: pip install pytesseract")
            
            # Convert PDF pages to images using pdf2image (requires Poppler)
            try:
                pages = convert_from_path(file_path, dpi=300)
            except Exception as poppler_error:
                if extracted_text.strip():
                    logger.warning(f"Poppler error but returning PyPDF2 text: {poppler_error}")
                    return extracted_text
                raise RuntimeError(f"Failed to convert PDF to images. Is Poppler installed? Error: {poppler_error}")
            
            logger.info(f"PDF has {len(pages)} pages, running OCR...")
            
            all_text = []
            custom_config = r'--oem 3 --psm 6'
            
            for i, page in enumerate(pages):
                logger.debug(f"Processing page {i + 1}/{len(pages)}")
                
                if page.mode not in ('L', 'RGB'):
                    page = page.convert('RGB')
                
                page_text = pytesseract.image_to_string(page, config=custom_config)
                
                if page_text.strip():
                    all_text.append(f"--- Page {i + 1} ---\n{page_text}")
            
            combined_text = "\n\n".join(all_text)
            logger.info(f"Extracted {len(combined_text)} characters from PDF via OCR")
            
            return combined_text
            
        except Exception as e:
            logger.error(f"Error extracting text from PDF: {e}", exc_info=True)
            raise RuntimeError(f"Failed to extract text from PDF: {str(e)}")
    
    def _clean_text(self, text: str) -> str:
        """
        Clean and normalize extracted text.
        
        - Remove excessive whitespace
        - Normalize line breaks
        - Remove non-printable characters
        
        Args:
            text: Raw extracted text
            
        Returns:
            Cleaned text
        """
        if not text:
            return ""
        
        # Remove non-printable characters (except newlines and tabs)
        text = re.sub(r'[^\x20-\x7E\n\t]', '', text)
        
        # Normalize multiple spaces to single space
        text = re.sub(r'[ \t]+', ' ', text)
        
        # Normalize multiple newlines to double newline (paragraph break)
        text = re.sub(r'\n{3,}', '\n\n', text)
        
        # Strip leading/trailing whitespace from each line
        lines = [line.strip() for line in text.split('\n')]
        text = '\n'.join(lines)
        
        # Strip leading/trailing whitespace from entire text
        return text.strip()
    
    def _get_preview(self, text: str, max_chars: int = 1000) -> str:
        """
        Get a preview of the text (first N characters).
        
        Args:
            text: Full text
            max_chars: Maximum characters for preview
            
        Returns:
            Preview text with ellipsis if truncated
        """
        if len(text) <= max_chars:
            return text
        
        # Try to break at a word boundary
        preview = text[:max_chars]
        last_space = preview.rfind(' ')
        
        if last_space > max_chars * 0.8:  # Only break at word if we're not losing too much
            preview = preview[:last_space]
        
        return preview + "..."


# Global instance for easy import
ocr_service = OCRService(tesseract_cmd=settings.tesseract_cmd)
