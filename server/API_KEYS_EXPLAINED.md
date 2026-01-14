# API Keys Explained - What You Need

## ❌ Redis API Key - NOT for Document Extraction

**Redis is a database/caching system**, not an LLM (Large Language Model) provider. You **cannot** use a Redis API key for document extraction.

## ✅ What You Actually Need

For document extraction with AI, you need **ONE** of these:

### Option 1: OpenAI API Key (Recommended for Hackathons)

**What it is:** OpenAI provides GPT models (GPT-4, GPT-3.5) that can extract structured data from documents.

**How to get it:**
1. Go to https://platform.openai.com/
2. Sign up or log in
3. Navigate to API Keys: https://platform.openai.com/api-keys
4. Click "Create new secret key"
5. Copy the key (starts with `sk-`)

**Cost:** Pay-as-you-go (~$0.01-0.03 per document)

**Add to `.env`:**
```env
OPENAI_API_KEY=sk-your-key-here
LLM_PROVIDER=openai
LLM_MODEL=gpt-4-turbo-preview
```

### Option 2: Anthropic API Key (Claude)

**What it is:** Anthropic provides Claude models that can extract structured data.

**How to get it:**
1. Go to https://console.anthropic.com/
2. Sign up or log in
3. Navigate to API Keys
4. Create a new API key
5. Copy the key (starts with `sk-ant-`)

**Add to `.env`:**
```env
ANTHROPIC_API_KEY=sk-ant-your-key-here
LLM_PROVIDER=anthropic
LLM_MODEL=claude-3-opus-20240229
```

## 🤔 When Would You Use Redis?

Redis could be used for:
- **Caching** extracted results
- **Session management**
- **Rate limiting**
- **Queue management** for background jobs

But Redis **cannot** extract data from documents - you still need OpenAI or Anthropic for that.

## 💡 Free/Cheap Options for Hackathons

### ✅ OpenAI Free Credits (BEST FOR HACKATHONS)
- **New accounts get $5-18 free credits** 🎉
- Enough for testing and demos
- GPT-3.5-turbo is very cheap (~$0.001 per document)
- GPT-4 is more expensive but more accurate
- **Recommended for hackathons!**

### ❌ Anthropic (Claude)
- **No free tier** - requires paid credits
- More expensive than OpenAI
- Better for production use cases
- Not recommended for hackathons unless you have budget

### Alternative: Mock Mode (Development Only)

If you want to test without an API key, you could modify the code to return mock data, but this won't work for real extraction.

## 📝 Summary

| Service | Purpose | Needed for Extraction? |
|---------|---------|------------------------|
| **OpenAI** | LLM for text extraction | ✅ YES |
| **Anthropic** | LLM for text extraction | ✅ YES |
| **Redis** | Database/Caching | ❌ NO (optional for caching) |
| **Tesseract** | OCR (text from images) | ✅ YES (for images) |

## 🚀 Quick Start (Use OpenAI - It's FREE!)

1. **Get OpenAI API Key** (FREE credits for new accounts):
   - Visit: https://platform.openai.com/api-keys
   - Create account (if you don't have one)
   - **You'll get $5-18 in free credits automatically!** 🎁
   - Click "Create new secret key"
   - Copy the key (starts with `sk-`)

2. **Add to `.env`:**
   ```env
   OPENAI_API_KEY=sk-your-actual-key-here
   LLM_PROVIDER=openai
   LLM_MODEL=gpt-3.5-turbo
   ```
   
   **Tip:** Use `gpt-3.5-turbo` instead of `gpt-4-turbo-preview` to save credits (it's much cheaper!)

3. **Start server:**
   ```bash
   python run.py
   ```

## 💰 Cost Comparison

| Provider | Free Tier | Cost per Document | Best For |
|----------|-----------|-------------------|----------|
| **OpenAI GPT-3.5** | ✅ $5-18 free | ~$0.001 | **Hackathons** 🏆 |
| **OpenAI GPT-4** | ✅ $5-18 free | ~$0.01-0.03 | Better accuracy |
| **Anthropic Claude** | ❌ No free tier | ~$0.015-0.03 | Production |

**Recommendation:** Use **OpenAI GPT-3.5-turbo** for hackathons - it's free and works great!

