# 🏆 Hackathon Setup Guide - FREE Option

## ✅ Use OpenAI (It's FREE for New Accounts!)

**Anthropic is NOT free** - so use OpenAI instead! New OpenAI accounts get **$5-18 in free credits** which is perfect for hackathons.

## 🚀 3-Step Setup

### Step 1: Get FREE OpenAI API Key

1. Go to: **https://platform.openai.com/**
2. Click "Sign up" (or log in if you have an account)
3. You'll automatically get **$5-18 in free credits** 🎉
4. Go to: **https://platform.openai.com/api-keys**
5. Click **"Create new secret key"**
6. Copy the key (starts with `sk-`)

**Note:** If you already used your free credits, you can:
- Create a new account with a different email
- Use GPT-3.5-turbo (very cheap, ~$0.001 per document)
- Or use Anthropic if you have budget

### Step 2: Update `.env` File

Open `server/.env` and make sure it has:

```env
# Use OpenAI (FREE for new accounts!)
OPENAI_API_KEY=sk-your-actual-key-here
LLM_PROVIDER=openai
LLM_MODEL=gpt-3.5-turbo

# Tesseract (for image OCR)
TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe

# Server
PORT=8000
```

**Important:** 
- Replace `sk-your-actual-key-here` with your actual OpenAI API key
- Use `gpt-3.5-turbo` instead of `gpt-4` to save credits (it's much cheaper!)

### Step 3: Run the Server

```bash
cd server
python run.py
```

That's it! Your API is ready at `http://localhost:8000`

## 💰 Cost Breakdown

| Model | Cost per Document | Free Credits Cover |
|-------|------------------|-------------------|
| GPT-3.5-turbo | ~$0.001 | **5,000+ documents** |
| GPT-4-turbo | ~$0.01-0.03 | **200-500 documents** |

**Recommendation:** Use `gpt-3.5-turbo` for hackathons - it's fast, cheap, and works great!

## 🧪 Test It

Visit: **http://localhost:8000/docs**

Try uploading a PDF or image with this schema:
```json
{
  "fields": [
    {"name": "Name", "type": "string", "required": true},
    {"name": "Amount", "type": "currency", "required": false}
  ]
}
```

## ❓ Troubleshooting

### "Insufficient credits" error
- You might have used all free credits
- Solution: Create new OpenAI account OR use GPT-3.5-turbo (much cheaper)

### "API key not found"
- Make sure `.env` file exists in `server/` directory
- Check the key starts with `sk-`
- Restart the server after updating `.env`

### Want better accuracy?
- Switch to `LLM_MODEL=gpt-4-turbo-preview` (but costs more)

## 🎯 Summary

- ✅ **OpenAI = FREE credits** ($5-18 for new accounts)
- ❌ **Anthropic = NOT free** (requires paid credits)
- 💡 **Use GPT-3.5-turbo** for hackathons (cheapest option)

Good luck with your hackathon! 🚀

