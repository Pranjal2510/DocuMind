# 🔍 Debugging PDF Extraction Issues

## Problem: Same Response for Every PDF

If you're getting the same extracted data for every PDF, here are things to check:

## ✅ Checklist

### 1. Check if OpenAI API Key is Set

```powershell
cd C:\Users\pranj\DocuMind\server
python -c "from src.config import settings; print('API Key:', 'SET' if settings.openai_api_key else 'NOT SET')"
```

If NOT SET, add to `.env`:
```env
OPENAI_API_KEY=sk-your-actual-key-here
```

### 2. Check Server Logs

When you upload a PDF, check the server console for:
- `Extracting text from file: filename.pdf`
- `Extracted text length: X characters`
- `Calling OpenAI API with model: gpt-3.5-turbo`
- `LLM response received`

### 3. Verify Text Extraction

The server now logs:
- Length of extracted text
- First 500 characters of extracted text
- What's being sent to LLM

Look for these in the server console output.

### 4. Test with Different PDFs

Try uploading PDFs with:
- Different names
- Different content
- Different structures

If all return the same data, the issue is likely:
- LLM not being called (check API key)
- Text extraction failing (check logs)
- LLM returning cached responses (unlikely)

## 🐛 Common Issues

### Issue 1: API Key Not Set
**Symptom:** Same response or error
**Fix:** Set `OPENAI_API_KEY` in `.env`

### Issue 2: Text Extraction Failing
**Symptom:** "No text could be extracted" error
**Fix:** Check if PDF has extractable text (not just images)

### Issue 3: LLM Not Processing
**Symptom:** Same response every time
**Fix:** Check server logs to see if LLM is actually being called

## 🔧 Enhanced Logging Added

I've added detailed logging to help debug:
- Text extraction length and preview
- LLM API calls
- Responses received
- Errors with full stack traces

## 📝 Next Steps

1. **Restart the server** to get new logging
2. **Upload a PDF** and watch the console
3. **Check the logs** for:
   - What text was extracted
   - If LLM was called
   - What response was received

## 🧪 Test Command

Test text extraction directly:
```python
from src.services.file_processor import FileProcessor
fp = FileProcessor()
text = fp.extract_text("path/to/your.pdf", "application/pdf")
print(f"Extracted: {len(text)} characters")
print(text[:500])
```

