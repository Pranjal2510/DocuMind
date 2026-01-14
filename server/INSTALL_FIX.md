# 🔧 Installation Fix Guide

## Problem
You're getting build errors when installing dependencies, likely from `pdf2image` or `pytesseract` which have system dependencies.

## ✅ Solution: Install Core Dependencies First

### Step 1: Upgrade pip (in your venv)

```powershell
python -m pip install --upgrade pip
```

### Step 2: Install Core Dependencies (No OCR)

I've updated `requirements.txt` to exclude problematic packages. Install the core dependencies:

```powershell
pip install -r requirements.txt
```

### Step 3: Install OCR Libraries Separately (Optional)

If you need OCR for images/scanned PDFs, install these separately:

**Option A: Using pip (if available)**
```powershell
pip install pytesseract pdf2image
```

**Option B: Manual Installation**

1. **Install Tesseract OCR:**
   - Download from: https://github.com/UB-Mannheim/tesseract/wiki
   - Install to: `C:\Program Files\Tesseract-OCR\`
   - Add to PATH or update `.env` with: `TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe`

2. **Install Python packages:**
   ```powershell
   pip install pytesseract
   pip install pdf2image
   ```

   **Note:** `pdf2image` requires Poppler on Windows:
   - Download: https://github.com/oschwartz10612/poppler-windows/releases/
   - Extract and add `bin` folder to PATH

### Step 4: Test Installation

```powershell
python run.py
```

## 🎯 What Changed

- Removed `pdf2image` and `pytesseract` from main requirements.txt
- Made OCR features optional (graceful fallback)
- Core functionality (PDF text, DOCX) works without OCR

## 📝 For Hackathons

**You can skip OCR installation** if you're only processing:
- ✅ PDFs with text (not scanned)
- ✅ DOCX files

OCR is only needed for:
- ❌ Scanned PDFs (images)
- ❌ Image files (JPEG, PNG, etc.)

## 🚀 Quick Start (Without OCR)

```powershell
# 1. Activate venv
venv\Scripts\activate

# 2. Install core dependencies
pip install -r requirements.txt

# 3. Run server
python run.py
```

The server will work for text-based PDFs and DOCX files without OCR!

