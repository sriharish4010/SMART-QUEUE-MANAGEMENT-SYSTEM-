# Rasa Chatbot for Smart Queue Management System

This directory contains the complete Rasa + OpenAI GPT hybrid chatbot implementation.

## Quick Start

1. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

2. Train the model:
   ```bash
   rasa train
   ```

3. Run Rasa server:
   ```bash
   rasa run --enable-api --cors "*"
   ```

4. Run action server (in another terminal):
   ```bash
   rasa run actions
   ```

## Testing

Test in CLI:
```bash
rasa shell
```

Test API:
```bash
curl -X POST http://localhost:5005/webhooks/rest/webhook \
  -H "Content-Type: application/json" \
  -d '{"sender": "test", "message": "hello"}'
```

## Documentation

See `README.md` for complete documentation.
