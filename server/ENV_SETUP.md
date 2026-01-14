# Environment Variables Setup Guide

## Required `.env` File

Create a `.env` file in the `server` directory with the following variables:

## 📋 Complete `.env` Template

```env
# ============================================
# SERVER CONFIGURATION
# ============================================
PORT=8000
HOST=0.0.0.0
ENVIRONMENT=development

# ============================================
# LLM CONFIGURATION (REQUIRED - Choose one provider)
# ============================================

# Option 1: OpenAI (Recommended)
OPENAI_API_KEY=sk-your-openai-api-key-here
LLM_PROVIDER=openai
LLM_MODEL=gpt-4-turbo-preview

# Option 2: Anthropic Claude
# ANTHROPIC_API_KEY=sk-ant-your-anthropic-api-key-here
# LLM_PROVIDER=anthropic
# LLM_MODEL=claude-3-opus-20240229

# ============================================
# FILE UPLOAD CONFIGURATION
# ============================================
MAX_FILE_SIZE=10485760
UPLOAD_DIR=./uploads
TEMP_DIR=./temp

# ============================================
# OCR CONFIGURATION (Required for image processing)
# ============================================

# Windows:
TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe

# Linux:
# TESSERACT_CMD=/usr/bin/tesseract

# macOS:
# TESSERACT_CMD=/usr/local/bin/tesseract

# ============================================
# CORS CONFIGURATION
# ============================================
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
ALLOW_CREDENTIALS=true

# ============================================
# API CONFIGURATION
# ============================================
API_PREFIX=/api
API_VERSION=v1
```

## 🔑 Variable Descriptions

### Server Configuration

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | No | `8000` | Port number for the FastAPI server |
| `HOST` | No | `0.0.0.0` | Host address (use `0.0.0.0` for all interfaces) |
| `ENVIRONMENT` | No | `development` | Environment mode (`development` or `production`) |

### LLM Configuration (REQUIRED - Choose One)

**OpenAI:**
| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `OPENAI_API_KEY` | Yes* | - | Your OpenAI API key (starts with `sk-`) |
| `LLM_PROVIDER` | No | `openai` | Set to `openai` for OpenAI |
| `LLM_MODEL` | No | `gpt-4-turbo-preview` | Model name: `gpt-4-turbo-preview`, `gpt-3.5-turbo` |

**Anthropic:**
| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `ANTHROPIC_API_KEY` | Yes* | - | Your Anthropic API key (starts with `sk-ant-`) |
| `LLM_PROVIDER` | No | `openai` | Set to `anthropic` for Anthropic |
| `LLM_MODEL` | No | `claude-3-opus-20240229` | Model: `claude-3-opus-20240229`, `claude-3-sonnet-20240229` |

*At least one LLM API key is required (OpenAI OR Anthropic)

### File Upload Configuration

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `MAX_FILE_SIZE` | No | `10485760` | Maximum file size in bytes (10MB default) |
| `UPLOAD_DIR` | No | `./uploads` | Directory for storing processed files |
| `TEMP_DIR` | No | `./temp` | Directory for temporary file processing |

### OCR Configuration

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `TESSERACT_CMD` | Yes** | `/usr/bin/tesseract` | Full path to Tesseract executable |

**Required if you want to process images or scanned PDFs

**Tesseract Paths by OS:**
- **Windows**: `C:\Program Files\Tesseract-OCR\tesseract.exe`
- **Linux**: `/usr/bin/tesseract`
- **macOS**: `/usr/local/bin/tesseract` or `/opt/homebrew/bin/tesseract`

### CORS Configuration

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `ALLOWED_ORIGINS` | No | `http://localhost:5173,http://localhost:3000` | Comma-separated list of allowed origins |
| `ALLOW_CREDENTIALS` | No | `true` | Allow credentials in CORS requests |

### API Configuration

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `API_PREFIX` | No | `/api` | URL prefix for all API endpoints |
| `API_VERSION` | No | `v1` | API version (for future use) |

## 🚀 Quick Setup Examples

### Minimal Setup (OpenAI)

```env
OPENAI_API_KEY=sk-your-key-here
LLM_PROVIDER=openai
TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe
```

### Minimal Setup (Anthropic)

```env
ANTHROPIC_API_KEY=sk-ant-your-key-here
LLM_PROVIDER=anthropic
TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe
```

### Production Setup

```env
ENVIRONMENT=production
PORT=8000
HOST=0.0.0.0

OPENAI_API_KEY=sk-your-production-key
LLM_PROVIDER=openai
LLM_MODEL=gpt-4-turbo-preview

MAX_FILE_SIZE=52428800
UPLOAD_DIR=/var/app/uploads
TEMP_DIR=/var/app/temp

TESSERACT_CMD=/usr/bin/tesseract

ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
ALLOW_CREDENTIALS=true
```

## 🔒 Security Notes

1. **Never commit `.env` to version control** - It's already in `.gitignore`
2. **Use strong API keys** - Keep them secret
3. **In production**, use environment variables from your hosting platform:
   - Heroku: Config Vars
   - AWS: Parameter Store / Secrets Manager
   - Docker: Environment variables
   - Vercel/Railway: Environment variables in dashboard

## ✅ Verification

After creating your `.env` file, verify it's loaded correctly:

```python
# Run this in Python shell from server directory
from src.config import settings
print(f"LLM Provider: {settings.llm_provider}")
print(f"Port: {settings.port}")
print(f"Tesseract: {settings.tesseract_cmd}")
```

## 🐛 Troubleshooting

### "API key not found" error
- Make sure `.env` file exists in the `server` directory
- Check that the API key variable name matches exactly (case-insensitive)
- Restart the server after updating `.env`

### "Tesseract not found" error
- Verify Tesseract is installed
- Check the path in `TESSERACT_CMD` matches your installation
- On Windows, use forward slashes or escaped backslashes: `C:/Program Files/...` or `C:\\Program Files\\...`

### CORS errors
- Add your frontend URL to `ALLOWED_ORIGINS`
- Use comma-separated list: `http://localhost:5173,http://localhost:3000`

