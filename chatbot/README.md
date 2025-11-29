# 🤖 Smart Queue Chatbot - Academic Implementation

## Overview
Professional AI + NLP Hybrid Chatbot for Smart Queue Token Management System

**Type**: Rasa + OpenAI GPT Hybrid  
**Mode**: Strict Rule-Based + Intelligent AI  
**Platform**: Rasa 3.x + OpenAI GPT-3.5/4.0  
**Architecture**: Academic-grade, Production-ready

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    USER INTERFACE                        │
│                   (React Component)                      │
└──────────────────────┬──────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────┐
│                   API GATEWAY                            │
│              (Node.js Express Route)                     │
└──────────────────────┬──────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────┐
│                   RASA NLU SERVER                        │
│  ┌──────────────┐  ┌────────────────┐  ┌─────────────┐ │
│  │ Intent       │  │ Entity         │  │ Dialogue    │ │
│  │ Classifier   │→ │ Extraction     │→ │ Management  │ │
│  └──────────────┘  └────────────────┘  └─────────────┘ │
└──────────────────────┬──────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────┐
│                 CUSTOM ACTIONS                           │
│  ┌──────────────┐  ┌────────────────┐  ┌─────────────┐ │
│  │ Queue Ops    │  │ Appointment    │  │ GPT         │ │
│  │ Actions      │  │ Actions        │  │ Fallback    │ │
│  └──────────────┘  └────────────────┘  └─────────────┘ │
└──────────────────────┬──────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────┐
│              BACKEND APIs + DATABASE                     │
│         (Express Server + MongoDB)                       │
└─────────────────────────────────────────────────────────┘
```

---

## 📋 Features

### 1. **Rule-Based Responses** (Rasa)
- ✅ Token status checking
- ✅ Queue position tracking
- ✅ Waiting time calculation
- ✅ Doctor information lookup
- ✅ Hospital information (hours, location, contact)
- ✅ Appointment booking guidance
- ✅ Prescription checking

### 2. **AI-Powered Responses** (GPT)
- 🤖 Complex medical queries
- 🤖 Natural language understanding
- 🤖 Context-aware conversations
- 🤖 Intelligent fallback handling
- 🤖 Multi-turn dialogue support

### 3. **Advanced NLP**
- 🧠 Intent classification (DIETClassifier)
- 🧠 Entity extraction
- 🧠 Sentiment analysis
- 🧠 Multi-language support ready
- 🧠 Fallback handling

---

## 🚀 Installation & Setup

### Step 1: Install Prerequisites

#### A. Install Python 3.8+ (for Rasa)
```bash
python --version  # Check if installed
```

#### B. Install Rasa
```bash
pip install rasa
pip install rasa-sdk
```

#### C. Install Python Dependencies
```bash
cd chatbot
pip install -r requirements.txt
```

Create `requirements.txt`:
```
rasa==3.6.0
rasa-sdk==3.6.0
openai==0.27.0
requests==2.31.0
python-dotenv==1.0.0
```

#### D. Install Node.js Dependencies
```bash
cd ../server
npm install axios
```

---

### Step 2: Configure Environment Variables

Create `.env` in `chatbot/` folder:
```env
# Rasa Configuration
RASA_SERVER_URL=http://localhost:5005
RASA_ACTION_SERVER_URL=http://localhost:5055

# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key_here

# Backend API
API_BASE_URL=http://localhost:5000/api
```

Update `server/.env`:
```env
# Add to existing .env file
RASA_SERVER_URL=http://localhost:5005
OPENAI_API_KEY=your_openai_api_key_here
```

---

### Step 3: Train Rasa Model

```bash
cd chatbot
rasa train
```

This will create a trained model in `models/` folder.

**Training Time**: ~5-10 minutes (first time)

---

### Step 4: Start Rasa Servers

#### Terminal 1: Rasa Core Server
```bash
cd chatbot
rasa run --enable-api --cors "*" --port 5005
```

#### Terminal 2: Rasa Action Server
```bash
cd chatbot
rasa run actions --port 5055
```

#### Terminal 3: Backend Server
```bash
cd server
node server.js
```

#### Terminal 4: Frontend (if needed)
```bash
cd server/client
npm run dev
```

---

## 📁 Project Structure

```
chatbot/
├── actions/
│   ├── __init__.py
│   └── actions.py           # Custom Python actions
├── data/
│   ├── nlu.yml             # Training data (intents + entities)
│   └── stories.yml         # Conversation flows
├── models/                 # Trained models (auto-generated)
├── config.yml              # Rasa NLU pipeline config
├── domain.yml              # Domain definition
├── rules.yml               # Rule-based policies
├── endpoints.yml           # Server endpoints
└── credentials.yml         # Channel credentials

server/routes/
└── chatbot.js              # Node.js API routes

server/client/src/components/
└── Chatbot.jsx             # React UI component
```

---

## 🎯 Usage

### 1. Add Chatbot to Your App

In `App.jsx`:
```jsx
import Chatbot from './components/Chatbot';

function App() {
  return (
    <div>
      {/* Your existing app */}
      <Chatbot />  {/* Add chatbot */}
    </div>
  );
}
```

### 2. Test the Chatbot

Open your app and click the chatbot button in the bottom-right corner.

**Try these queries:**
- "Check my token status"
- "What is my position in queue?"
- "Find a cardiologist"
- "Hospital timings"
- "Book an appointment"
- "What are visiting hours?"

---

## 🧪 Testing & Development

### Test Rasa in CLI
```bash
cd chatbot
rasa shell
```

### Test Rasa API
```bash
curl -X POST http://localhost:5005/webhooks/rest/webhook \
  -H "Content-Type: application/json" \
  -d '{"sender": "test_user", "message": "hello"}'
```

### Debug Actions
```bash
cd chatbot
rasa run actions --debug
```

### Retrain Model
```bash
cd chatbot
rasa train
```

---

## 🎨 Customization

### Add New Intents

1. **Update `data/nlu.yml`**:
```yaml
- intent: check_lab_results
  examples: |
    - show my lab results
    - check test reports
    - blood test results
```

2. **Update `domain.yml`**:
```yaml
intents:
  - check_lab_results

responses:
  utter_lab_results:
    - text: "I'll help you check your lab results."
```

3. **Add Action in `actions/actions.py`**:
```python
class ActionCheckLabResults(Action):
    def name(self) -> Text:
        return "action_check_lab_results"
    
    def run(self, dispatcher, tracker, domain):
        # Your logic here
        dispatcher.utter_message(text="Lab results logic")
        return []
```

4. **Retrain**:
```bash
rasa train
```

---

## 📊 Evaluation

### Test Model Accuracy
```bash
cd chatbot
rasa test nlu --nlu data/nlu.yml
```

### Cross-validation
```bash
rasa test nlu --nlu data/nlu.yml --cross-validation
```

### Conversation Testing
```bash
rasa test core --stories data/stories.yml
```

---

## 🔧 Troubleshooting

### Issue: Rasa server not starting
**Solution**:
```bash
# Check Python version
python --version  # Should be 3.8+

# Reinstall Rasa
pip uninstall rasa rasa-sdk
pip install rasa rasa-sdk
```

### Issue: Actions not working
**Solution**:
```bash
# Make sure action server is running
rasa run actions --port 5055

# Check endpoints.yml
action_endpoint:
  url: "http://localhost:5055/webhook"
```

### Issue: GPT not responding
**Solution**:
- Check OPENAI_API_KEY in `.env`
- Verify OpenAI API quota
- Check network connectivity

### Issue: Backend API connection failed
**Solution**:
- Ensure backend server is running on port 5000
- Check API_BASE_URL in chatbot actions
- Verify CORS settings

---

## 📚 Academic Implementation Details

### NLP Pipeline Components

1. **WhitespaceTokenizer**: Splits text into tokens
2. **RegexFeaturizer**: Extracts regex-based features
3. **LexicalSyntacticFeaturizer**: Extracts linguistic features
4. **CountVectorsFeaturizer**: Creates bag-of-words representations
5. **DIETClassifier**: Dual Intent Entity Transformer
6. **EntitySynonymMapper**: Maps entity synonyms
7. **ResponseSelector**: Selects appropriate responses
8. **FallbackClassifier**: Handles low-confidence predictions

### Policies

1. **RulePolicy**: Handles rule-based conversations
2. **TEDPolicy**: Transformer Embedding Dialogue Policy
3. **MemoizationPolicy**: Remembers training stories

---

## 🎓 Research & Academic Use

This implementation is suitable for:
- ✅ Academic projects
- ✅ Research papers
- ✅ Thesis/dissertation
- ✅ Production deployment
- ✅ Scalability demonstrations

### Citation
```
Smart Queue Token Management System - AI Chatbot
Hybrid Rasa + OpenAI GPT Architecture
2025
```

---

## 🚀 Production Deployment

### Performance Optimization
- Use Rasa X for model monitoring
- Implement caching for frequent queries
- Load balancing for multiple Rasa instances
- Redis for session management

### Security
- API authentication tokens
- Rate limiting
- Input sanitization
- HTTPS/SSL

### Monitoring
- Track conversation analytics
- Monitor response times
- Log fallback rates
- A/B testing for responses

---

## 📞 Support

For issues or questions:
1. Check logs in `chatbot/models/`
2. Review Rasa documentation: https://rasa.com/docs
3. OpenAI API docs: https://platform.openai.com/docs

---

## 🎉 Congratulations!

You now have a professional, academic-grade AI chatbot with:
- ✅ Rule-based NLP (Rasa)
- ✅ Intelligent AI (GPT)
- ✅ Real-time integration
- ✅ Production-ready architecture
- ✅ Scalable design

**Status**: Ready for academic submission and production deployment! 🚀
