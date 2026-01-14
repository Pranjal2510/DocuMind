# Quick Start Guide

## 1. Install Dependencies

```bash
# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# Install packages
pip install -r requirements.txt
```

## 2. Install Tesseract OCR

**Windows:**
1. Download from: https://github.com/UB-Mannheim/tesseract/wiki
2. Install to default location: `C:\Program Files\Tesseract-OCR\`
3. Update `.env` with: `TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe`

**Linux:**
```bash
sudo apt-get install tesseract-ocr
```

**macOS:**
```bash
brew install tesseract
```

## 3. Configure Environment

```bash
# Copy example env file
cp .env.example .env

# Edit .env and add your API keys:
# - OPENAI_API_KEY (or ANTHROPIC_API_KEY)
# - TESSERACT_CMD (path to tesseract executable)
```

## 4. Run the Server

```bash
# Option 1: Using run.py
python run.py

# Option 2: Using uvicorn directly
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

## 5. Test the API

Visit http://localhost:8000/docs to see the interactive API documentation.

### Test with cURL:

```bash
curl -X POST "http://localhost:8000/api/upload" \
  -F "file=@your-document.pdf" \
  -F 'schema={"fields":[{"name":"Name","type":"string","required":true}]}'
```

## Troubleshooting

### "No module named 'src'"
Make sure you're running from the `server` directory:
```bash
cd server
python run.py
```

### "Tesseract not found"
- Check that Tesseract is installed
- Verify the path in `.env` matches your installation
- On Windows, use double backslashes or forward slashes in the path

### "OpenAI API key not found"
- Make sure you've created a `.env` file
- Add your API key: `OPENAI_API_KEY=sk-...`
- Restart the server after updating `.env`

