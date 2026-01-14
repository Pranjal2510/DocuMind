# DocuMind Backend Server

AI-powered document extraction backend built with FastAPI and Python.

## Features

- 📄 **Multi-format Support**: PDF, DOCX, and images (JPEG, PNG, GIF, BMP, TIFF)
- 🔍 **OCR Capabilities**: Automatic text extraction from images and scanned PDFs
- 🤖 **LLM Integration**: OpenAI GPT-4 and Anthropic Claude support
- 📊 **Structured Extraction**: Extract data based on custom schemas
- ⚡ **Fast Processing**: Async file handling with FastAPI
- 🛡️ **Type Safety**: Full Pydantic validation

## Prerequisites

- Python 3.11+
- Tesseract OCR (for image OCR)
- OpenAI API key OR Anthropic API key

### Installing Tesseract OCR

**Ubuntu/Debian:**
```bash
sudo apt-get install tesseract-ocr
```

**macOS:**
```bash
brew install tesseract
```

**Windows:**
Download from: https://github.com/UB-Mannheim/tesseract/wiki

## Installation

1. **Create virtual environment:**
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. **Install dependencies:**
```bash
pip install -r requirements.txt
```

3. **Set up environment variables:**
```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```env
OPENAI_API_KEY=your-openai-api-key
# OR
ANTHROPIC_API_KEY=your-anthropic-api-key

LLM_PROVIDER=openai  # or anthropic
LLM_MODEL=gpt-4-turbo-preview

TESSERACT_CMD=/usr/bin/tesseract  # Path to tesseract
```

## Running the Server

### Development Mode
```bash
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

Or use the Python script:
```bash
python -m src.main
```

### Production Mode
```bash
uvicorn src.main:app --host 0.0.0.0 --port 8000 --workers 4
```

The API will be available at:
- API: http://localhost:8000
- Docs: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Upload & Extract

**POST** `/api/upload`

Upload a document and extract structured data.

**Request:**
- `file` (multipart/form-data): Document file (PDF, DOCX, or image)
- `schema` (optional, form-data): JSON schema defining fields to extract

**Example Schema:**
```json
{
  "fields": [
    {"name": "Name", "type": "string", "required": true},
    {"name": "Date", "type": "date", "required": false},
    {"name": "Amount", "type": "currency", "required": false}
  ]
}
```

**Response:**
```json
{
  "success": true,
  "file_id": "uuid",
  "filename": "document.pdf",
  "file_type": "application/pdf",
  "text_preview": "Preview of extracted text...",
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

### Health Check

**GET** `/health`

Returns server health status.

## Usage Examples

### Using cURL

```bash
curl -X POST "http://localhost:8000/api/upload" \
  -F "file=@document.pdf" \
  -F 'schema={"fields":[{"name":"Name","type":"string","required":true}]}'
```

### Using Python

```python
import requests

url = "http://localhost:8000/api/upload"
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

### Using JavaScript/Fetch

```javascript
const formData = new FormData();
formData.append('file', fileInput.files[0]);
formData.append('schema', JSON.stringify({
  fields: [
    { name: 'Name', type: 'string', required: true },
    { name: 'Amount', type: 'currency', required: false }
  ]
}));

const response = await fetch('http://localhost:8000/api/upload', {
  method: 'POST',
  body: formData
});

const result = await response.json();
console.log(result);
```

## Project Structure

```
server/
├── src/
│   ├── api/              # API routes
│   │   └── upload.py     # Upload endpoint
│   ├── models/           # Pydantic models
│   │   └── schemas.py
│   ├── services/         # Business logic
│   │   ├── file_processor.py  # Text extraction
│   │   └── llm_service.py     # LLM integration
│   ├── config.py         # Configuration
│   └── main.py           # FastAPI app
├── uploads/              # Processed files (created automatically)
├── temp/                 # Temporary files (created automatically)
├── requirements.txt
├── .env.example
└── README.md
```

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `8000` |
| `HOST` | Server host | `0.0.0.0` |
| `ENVIRONMENT` | Environment (development/production) | `development` |
| `OPENAI_API_KEY` | OpenAI API key | Required if using OpenAI |
| `ANTHROPIC_API_KEY` | Anthropic API key | Required if using Anthropic |
| `LLM_PROVIDER` | LLM provider (openai/anthropic) | `openai` |
| `LLM_MODEL` | Model name | `gpt-4-turbo-preview` |
| `MAX_FILE_SIZE` | Max file size in bytes | `10485760` (10MB) |
| `TESSERACT_CMD` | Path to tesseract executable | `/usr/bin/tesseract` |
| `ALLOWED_ORIGINS` | CORS allowed origins | `http://localhost:5173` |

## Supported File Types

- **PDF**: Text extraction + OCR fallback for scanned PDFs
- **DOCX**: Direct text extraction
- **Images**: JPEG, PNG, GIF, BMP, TIFF (OCR required)

## LLM Providers

### OpenAI
- Models: `gpt-4-turbo-preview`, `gpt-3.5-turbo`
- Requires: `OPENAI_API_KEY`

### Anthropic
- Models: `claude-3-opus-20240229`, `claude-3-sonnet-20240229`
- Requires: `ANTHROPIC_API_KEY`

## Error Handling

The API returns standard HTTP status codes:
- `200`: Success
- `400`: Bad request (invalid input)
- `413`: File too large
- `422`: Unprocessable entity (no text extracted)
- `500`: Internal server error

## Development

### Running Tests
```bash
pytest
```

### Code Formatting
```bash
black src/
ruff check src/
```

## Production Deployment

1. Set `ENVIRONMENT=production`
2. Use a production WSGI server (Gunicorn + Uvicorn workers)
3. Set up proper CORS origins
4. Configure file storage (S3, etc.) for uploads
5. Set up monitoring and logging

## License

ISC
