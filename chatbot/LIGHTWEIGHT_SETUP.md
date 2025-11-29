# Lightweight Chatbot Setup Guide

## Quick Setup (No Rasa Required!)

This lightweight version uses **OpenAI GPT directly** without requiring Rasa installation, solving the disk space issue.

### Prerequisites
- Python 3.7+ (✅ You have 3.13.7)
- OpenAI API Key ([Get one here](https://platform.openai.com/api-keys))
- ~10MB disk space (vs. 500MB+ for Rasa)

---

## Step 1: Install Dependencies (~5 minutes)

```powershell
cd "d:\project zip flies\SQM3 (2)\SQM3\chatbot"
pip install -r requirements-lightweight.txt
```

**Total installation size: ~8-10MB** (vs. 500MB+ for full Rasa)

---

## Step 2: Configure OpenAI API Key

Create `.env` file in the chatbot folder:

```env
OPENAI_API_KEY=sk-your-api-key-here
API_BASE_URL=http://localhost:5000/api
```

**Get your API key:**
1. Go to https://platform.openai.com/api-keys
2. Sign up or log in
3. Click "Create new secret key"
4. Copy the key starting with `sk-`

---

## Step 3: Start the Chatbot Server

```powershell
cd "d:\project zip flies\SQM3 (2)\SQM3\chatbot"
python lightweight-chatbot.py
```

You should see:
```
🤖 Lightweight Chatbot Server Starting...
📡 Listening on http://localhost:5005
🔑 Make sure OPENAI_API_KEY is set in .env file
```

---

## Step 4: Test the Chatbot

Open a new terminal and test with curl:

```powershell
curl -X POST http://localhost:5005/webhooks/rest/webhook `
  -H "Content-Type: application/json" `
  -d '{"sender":"test-user","message":"Hello"}'
```

Expected response:
```json
[
  {
    "recipient_id": "test-user",
    "text": "Hello! I'm here to help with the Smart Queue Management System..."
  }
]
```

---

## Step 5: Integrate with Frontend

The existing `Chatbot.jsx` component and `server/routes/chatbot.js` are already configured to work with this server!

Just make sure your backend server is running on port 5000, and the chatbot will automatically connect.

---

## How It Works

### Architecture
```
User → React Chatbot Component → Node.js Backend (/api/chatbot/message)
       ↓
Node.js → Lightweight Python Server (localhost:5005)
       ↓
Python → OpenAI GPT-3.5 API → Smart Response
       ↓
Python ← Backend APIs (token status, doctors, etc.) ← Real Data
       ↓
User ← Enhanced Response with Real Data
```

### Key Features
✅ **Natural Language Understanding** - GPT understands context and intent
✅ **Real Data Integration** - Connects to your backend APIs
✅ **Conversation Memory** - Remembers context within conversation
✅ **Automatic Intent Detection** - No manual training needed
✅ **Easy to Deploy** - No complex ML model training
✅ **Low Disk Space** - Only ~10MB vs. 500MB+ for Rasa

---

## Example Conversations

**Check Token Status:**
```
User: "Check my token 12345"
Bot: "Let me check token 12345 for you..."
     [Calls API]
     "Token 12345 is currently WAITING. You are #3 in the queue with an estimated wait time of 15 minutes."
```

**Find Doctor:**
```
User: "I need a cardiologist"
Bot: "Here are our available cardiologists:
     - Dr. Sarah Johnson (Cardiology)
     - Dr. Michael Chen (Cardiology)
     Would you like to book an appointment with any of them?"
```

**Complex Query:**
```
User: "What are the hospital timings and can I reschedule my appointment?"
Bot: "Our hospital is open Monday-Friday 8 AM to 8 PM, and Saturday 9 AM to 5 PM.
     
     Yes, you can reschedule your appointment. Could you please provide your token number or appointment ID?"
```

---

## Comparison with Full Rasa Setup

| Feature | Lightweight (GPT) | Full Rasa |
|---------|------------------|-----------|
| Installation Size | ~10MB | 500MB+ |
| Training Required | No | Yes (5-10 min) |
| Disk Space | Minimal | 1-2GB |
| Setup Time | 2 minutes | 30+ minutes |
| Natural Language | Excellent | Good |
| Custom Actions | ✅ Yes | ✅ Yes |
| Offline Support | ❌ No | ✅ Yes |
| Cost | API calls (~$0.001/msg) | Free |

---

## Troubleshooting

### "OpenAI API Key not set"
- Create `.env` file with `OPENAI_API_KEY=sk-...`
- Restart the server

### "Connection refused to localhost:5005"
- Make sure lightweight-chatbot.py is running
- Check if port 5005 is available: `netstat -ano | findstr :5005`

### "No response from backend API"
- Ensure Node.js server is running on port 5000
- Check `API_BASE_URL` in .env file

### "Rate limit exceeded"
- OpenAI has rate limits for free tier
- Upgrade to paid plan or add retry logic

---

## Next Steps

1. **Get OpenAI API Key** - https://platform.openai.com/api-keys
2. **Install dependencies** - `pip install -r requirements-lightweight.txt`
3. **Configure .env** - Add your API key
4. **Start server** - `python lightweight-chatbot.py`
5. **Test** - Open your app and click the chatbot icon
6. **Customize** - Edit `SYSTEM_PROMPT` in lightweight-chatbot.py to adjust personality

---

## Production Deployment

For production, consider:

1. **Use environment variables** instead of .env file
2. **Add rate limiting** to prevent API abuse
3. **Implement caching** for common queries
4. **Add logging** for monitoring
5. **Use gunicorn** instead of Flask dev server:
   ```bash
   pip install gunicorn
   gunicorn -w 4 -b 0.0.0.0:5005 lightweight-chatbot:app
   ```

---

## Support

For issues or questions:
- Check the logs in terminal where lightweight-chatbot.py is running
- Test API endpoints directly with curl
- Verify OpenAI API key is valid

Enjoy your lightweight, intelligent chatbot! 🤖✨
