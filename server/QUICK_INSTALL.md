# 🚀 Quick Install & Run Guide

## Step-by-Step Instructions

### 1. Make sure you're in the server directory

```powershell
cd C:\Users\pranj\DocuMind\server
```

### 2. Activate Virtual Environment

```powershell
venv\Scripts\activate
```

You should see `(venv)` at the start of your prompt.

### 3. Install Dependencies

**Option A: Install from requirements.txt**
```powershell
pip install -r requirements.txt
```

**Option B: Install core packages individually (if above fails)**
```powershell
pip install fastapi
pip install uvicorn[standard]
pip install python-multipart
pip install pydantic pydantic-settings
pip install PyPDF2 python-docx Pillow
pip install openai anthropic
pip install python-dotenv httpx aiofiles
```

### 4. Verify Installation

```powershell
python -c "import fastapi; print('FastAPI installed!')"
python -c "import uvicorn; print('Uvicorn installed!')"
```

### 5. Check .env File

Make sure `server/.env` exists and has:
```env
OPENAI_API_KEY=sk-your-key-here
LLM_PROVIDER=openai
LLM_MODEL=gpt-3.5-turbo
PORT=8000
```

### 6. Run the Server

```powershell
python run.py
```

You should see:
```
INFO:     Started server process
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:8000
```

### 7. Test It

Open browser: **http://localhost:8000/docs**

## 🐛 Troubleshooting

### "No module named 'fastapi'"
- Make sure virtual environment is activated: `venv\Scripts\activate`
- Install: `pip install fastapi`

### "API key not found"
- Check `.env` file exists in `server/` directory
- Make sure it has `OPENAI_API_KEY=sk-...`

### "Port already in use"
- Change port in `.env`: `PORT=8001`
- Or kill the process using port 8000

### Still having issues?
Run this to see what's installed:
```powershell
pip list | findstr fastapi
pip list | findstr uvicorn
```

