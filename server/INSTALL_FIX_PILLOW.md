# 🔧 Fix Pillow Installation Error

## Problem
Pillow 10.1.0 has build issues with Python 3.13. Use a newer version.

## ✅ Solution: Install Pillow Separately

Run these commands:

```powershell
# Skip Pillow for now and install everything else
pip install fastapi uvicorn[standard] python-multipart pydantic pydantic-settings PyPDF2 python-docx openai anthropic python-dotenv httpx aiofiles email-validator

# Then install Pillow separately (newer version)
pip install Pillow --upgrade
```

**OR** install without version pinning:

```powershell
pip install fastapi uvicorn[standard] python-multipart pydantic pydantic-settings PyPDF2 python-docx openai anthropic python-dotenv httpx aiofiles email-validator Pillow
```

## Alternative: Skip Pillow (if not using images)

If you're only processing PDFs and DOCX files (not images), you can skip Pillow:

```powershell
pip install fastapi uvicorn[standard] python-multipart pydantic pydantic-settings PyPDF2 python-docx openai anthropic python-dotenv httpx aiofiles email-validator
```

Pillow is only needed for image processing (JPEG, PNG, etc.).

