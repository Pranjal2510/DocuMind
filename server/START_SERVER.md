# 🚀 Complete Server Startup Guide

## Step-by-Step Commands

### 1. Navigate to Server Directory

```powershell
cd C:\Users\pranj\DocuMind\server
```

### 2. Create Virtual Environment (First Time Only)

```powershell
python -m venv venv
```

### 3. Activate Virtual Environment

```powershell
venv\Scripts\activate
```

**You should see `(venv)` at the start of your prompt!**

### 4. Upgrade pip

```powershell
python -m pip install --upgrade pip
```

### 5. Install All Dependencies

```powershell
pip install -r requirements.txt
```

**OR install individually if above fails:**

```powershell
pip install fastapi uvicorn[standard] python-multipart pydantic pydantic-settings PyPDF2 python-docx Pillow openai anthropic python-dotenv httpx aiofiles email-validator
```

### 6. Verify Installation

```powershell
python -c "import fastapi; import uvicorn; print('✅ All dependencies installed!')"
```

### 7. Check .env File

Make sure `server/.env` exists and has:

```env
OPENAI_API_KEY=sk-your-actual-key-here
LLM_PROVIDER=openai
LLM_MODEL=gpt-3.5-turbo
PORT=8000
TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe
```

### 8. Run the Server

```powershell
python run.py
```

**OR:**

```powershell
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

## ✅ Success Indicators

You should see:
```
INFO:     Started server process [xxxxx]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
```

## 🔍 Quick Test

Open browser: **http://localhost:8000/docs**

You should see the FastAPI interactive documentation!

## 🐛 Troubleshooting

### "No module named 'uvicorn'"
- Make sure virtual environment is activated: `venv\Scripts\activate`
- Install: `pip install uvicorn[standard]`

### "No module named 'fastapi'"
- Install: `pip install fastapi`

### "API key not found"
- Create `.env` file in `server/` directory
- Add: `OPENAI_API_KEY=sk-your-key-here`

### Still having issues?
Run this to see what's installed:
```powershell
pip list | findstr -i "fastapi uvicorn openai"
```

