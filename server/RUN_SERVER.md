# 🚀 How to Run the Server

## ⚠️ Important: This is a Python Server, NOT Node.js!

The server uses **Python + FastAPI**, not Node.js. Use Python commands, not `npm`.

## 📋 Step-by-Step Setup

### 1. Navigate to Server Directory

```powershell
cd server
```

### 2. Create Virtual Environment (First Time Only)

```powershell
# Create virtual environment
python -m venv venv

# Activate virtual environment
venv\Scripts\activate
```

You should see `(venv)` in your terminal prompt.

### 3. Install Python Dependencies

```powershell
pip install -r requirements.txt
```

### 4. Set Up Environment Variables

Create a `.env` file in the `server` directory:

```powershell
# Copy example (if you have one)
copy .env.example .env

# Or create manually
notepad .env
```

Add your OpenAI API key:
```env
OPENAI_API_KEY=sk-your-key-here
LLM_PROVIDER=openai
LLM_MODEL=gpt-3.5-turbo
TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe
```

### 5. Run the Server

```powershell
# Option 1: Using run.py (Recommended)
python run.py

# Option 2: Using uvicorn directly
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

The server will start at: **http://localhost:8000**

## ✅ Quick Commands Reference

```powershell
# Activate virtual environment
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run server
python run.py

# Check if server is running
# Visit: http://localhost:8000/docs
```

## 🐛 Common Issues

### "python is not recognized"
- Install Python 3.11+ from https://www.python.org/
- Make sure Python is added to PATH during installation

### "No module named 'fastapi'"
- Make sure virtual environment is activated: `venv\Scripts\activate`
- Install dependencies: `pip install -r requirements.txt`

### "npm error" or "package.json not found"
- **You're in the wrong directory!** This is Python, not Node.js
- Make sure you're in the `server` directory
- Use `python` commands, not `npm` commands

### "API key not found"
- Create `.env` file in `server` directory
- Add your `OPENAI_API_KEY`
- Restart the server

## 📁 Directory Structure

```
DocuMind/
├── client/          # Frontend (React - uses npm)
│   └── package.json  # ← npm commands here
│
└── server/          # Backend (Python - uses pip)
    └── requirements.txt  # ← pip commands here
```

## 🎯 Summary

| Task | Command |
|------|---------|
| **Install dependencies** | `pip install -r requirements.txt` |
| **Run server** | `python run.py` |
| **Activate venv** | `venv\Scripts\activate` |

**Remember:** Server = Python, Client = Node.js

