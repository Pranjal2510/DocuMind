# 📄 Document Extraction Endpoint

## Endpoint Created: `POST /api/extract`

A dedicated endpoint for extracting structured information from uploaded documents.

## Features

- ✅ Accepts PDF, DOCX, and image files
- ✅ Extracts raw text from documents
- ✅ Uses AI/LLM to extract structured data
- ✅ Supports custom extraction schemas
- ✅ Returns confidence scores
- ✅ Detailed logging for debugging

## API Usage

### Endpoint
```
POST http://localhost:8000/api/extract
```

### Request Format
- **Content-Type:** `multipart/form-data`
- **Parameters:**
  - `file` (required): Document file to extract from
  - `schema` (optional): JSON schema defining fields to extract

### Example Request (cURL)

```bash
curl -X POST "http://localhost:8000/api/extract" \
  -F "file=@document.pdf" \
  -F 'schema={"fields":[{"name":"Name","type":"string","required":true},{"name":"Amount","type":"currency","required":false}]}'
```

### Example Request (JavaScript/Fetch)

```javascript
const formData = new FormData();
formData.append('file', fileInput.files[0]);
formData.append('schema', JSON.stringify({
  fields: [
    { name: 'Name', type: 'string', required: true },
    { name: 'Date', type: 'date', required: false },
    { name: 'Amount', type: 'currency', required: false }
  ]
}));

const response = await fetch('http://localhost:8000/api/extract', {
  method: 'POST',
  body: formData
});

const result = await response.json();
console.log(result);
```

### Example Request (Python)

```python
import requests

url = "http://localhost:8000/api/extract"
files = {"file": open("document.pdf", "rb")}
data = {
    "schema": json.dumps({
        "fields": [
            {"name": "Name", "type": "string", "required": True},
            {"name": "Amount", "type": "currency", "required": False}
        ]
    })
}

response = requests.post(url, files=files, data=data)
print(response.json())
```

## Response Format

```json
{
  "success": true,
  "file_id": "uuid-string",
  "filename": "document.pdf",
  "file_type": "application/pdf",
  "text_preview": "Preview of extracted text (first 500 chars)...",
  "extracted_data": {
    "Name": "John Doe",
    "Date": "2024-01-15",
    "Amount": 1234.56
  },
  "confidence": 0.95,
  "processing_time": 2.34,
  "timestamp": "2024-01-15T10:30:00"
}
```

## Schema Format

The schema parameter defines which fields to extract:

```json
{
  "fields": [
    {
      "name": "FieldName",
      "type": "string|number|date|currency",
      "required": true|false,
      "description": "Optional description"
    }
  ]
}
```

### Field Types
- `string`: Text values
- `number`: Numeric values
- `date`: Dates (returned as ISO 8601 format: YYYY-MM-DD)
- `currency`: Monetary amounts (returned as numbers)

## Default Schema

If no schema is provided, the endpoint uses a default schema:
- `Name` (string, required)
- `Date` (date, optional)
- `Amount` (currency, optional)

## Health Check

Check if extraction service is ready:

```
GET http://localhost:8000/api/extract/health
```

Response:
```json
{
  "status": "healthy",
  "llm_provider": "openai",
  "llm_model": "gpt-3.5-turbo",
  "supported_formats": ["PDF", "DOCX", "JPEG", "PNG", "GIF", "BMP", "TIFF"]
}
```

## Supported File Types

- **PDF**: Text extraction + OCR fallback for scanned PDFs
- **DOCX**: Direct text extraction
- **Images**: JPEG, PNG, GIF, BMP, TIFF (requires OCR/Tesseract)

## Error Responses

### File Too Large
```json
{
  "detail": "File size exceeds maximum allowed size of 10MB"
}
```

### Unsupported File Type
```json
{
  "detail": "Unsupported file type. Supported: PDF, DOCX, JPEG, PNG, GIF, BMP, TIFF"
}
```

### No Text Extracted
```json
{
  "detail": "No text could be extracted from the document. The document might be image-only (scanned PDF)."
}
```

### LLM Extraction Failed
```json
{
  "detail": "Failed to extract data from document: [error message]"
}
```

## Testing

1. **Start the server:**
   ```powershell
   python run.py
   ```

2. **Visit API docs:**
   http://localhost:8000/docs

3. **Test the endpoint:**
   - Go to `/api/extract` endpoint
   - Click "Try it out"
   - Upload a file
   - Optionally provide a schema
   - Click "Execute"

## Notes

- Files are temporarily stored during processing
- Processed files are moved to `uploads/` directory
- Extraction uses OpenAI/Anthropic LLM based on configuration
- Processing time includes text extraction + LLM processing

