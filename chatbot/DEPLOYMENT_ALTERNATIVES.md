# Chatbot Deployment Alternatives




## Issue: Disk Space Limitation
The full Rasa installation requires ~500MB+ disk space and failed with "No space left on device" error.

## Alternative Solutions

### Option 1: Use Rasa Open Source (Cloud-Based)
Deploy the chatbot to a cloud service with adequate disk space:

1. **Deploy to Docker**
   ```bash
   # Install Docker Desktop first
   docker pull rasa/rasa:3.6.0-full
   docker run -v ${PWD}:/app rasa/rasa:3.6.0-full train
   docker run -p 5005:5005 -v ${PWD}:/app rasa/rasa:3.6.0-full run --enable-api --cors "*"
   ```

2. **Deploy to Heroku**
   - Create Heroku app
   - Use Rasa buildpack
   - Push chatbot code
   - No local installation needed

### Option 2: Use OpenAI GPT Only (Lightweight)
Skip Rasa entirely and use OpenAI GPT for all conversations:

**Advantages:**
- No disk space required for Rasa
- Only needs `pip install openai requests` (~5MB)
- Still provides intelligent conversations
- Easier to maintain

**Implementation:**
- Already created in `server/routes/chatbot.js`
- Uses fallback to GPT when Rasa unavailable
- Can be used as primary chatbot

### Option 3: Free Disk Space (Recommended if staying with Rasa)
```powershell
# Check current disk usage
Get-PSDrive C

# Clear temp files
Remove-Item -Path $env:TEMP\* -Recurse -Force -ErrorAction SilentlyContinue

# Clear pip cache
pip cache purge

# Clear npm cache
npm cache clean --force

# Then retry installation
pip install --no-cache-dir rasa rasa-sdk
```

### Option 4: Minimal Rasa Installation
Install only action server without full Rasa:
```bash
pip install rasa-sdk  # Only ~20MB
```

Then use Rasa X cloud or hosted Rasa server for training.

## Recommended Approach for This Project

Given the disk space constraint, I recommend **Option 2: OpenAI GPT Only**

### Why?
1. ✅ No disk space needed for large dependencies
2. ✅ Already integrated in the code
3. ✅ Provides intelligent, context-aware responses
4. ✅ Can access backend APIs for token status, appointments, etc.
5. ✅ Easier deployment and maintenance
6. ✅ Better for complex, natural language queries

### How to Enable GPT-Only Mode

1. **Set OpenAI API Key**
   ```bash
   # Create .env in chatbot folder
   OPENAI_API_KEY=your_api_key_here
   ```

2. **Install lightweight dependencies**
   ```bash
   pip install openai requests python-dotenv
   ```

3. **Update server/routes/chatbot.js**
   Already configured to use GPT fallback when Rasa unavailable

4. **Test the chatbot**
   - Frontend will send messages to `/api/chatbot/message`
   - Backend will call OpenAI GPT directly
   - GPT will use context about Smart Queue system to respond

## Next Steps

Choose an option above and proceed accordingly. For immediate testing without disk space issues, use Option 2.
