# Simple test to verify chatbot setup
import os
from dotenv import load_dotenv

load_dotenv()

print("=" * 60)
print("Chatbot Configuration Test")
print("=" * 60)

# Check API key
api_key = os.getenv('OPENAI_API_KEY', '')
if api_key and api_key != 'sk-your-api-key-here':
    print(f"[OK] OPENAI_API_KEY found (starts with: {api_key[:15]}...)")
else:
    print("[ERROR] OPENAI_API_KEY not configured!")
    exit(1)

# Test OpenAI connection
try:
    import openai
    print("[OK] OpenAI module imported")
    
    # Note: Using older openai API style that's compatible with installed version
    import requests
    response = requests.post(
        'https://api.openai.com/v1/chat/completions',
        headers={
            'Authorization': f'Bearer {api_key}',
            'Content-Type': 'application/json'
        },
        json={
            'model': 'gpt-3.5-turbo',
            'messages': [{'role': 'user', 'content': 'Say hello'}],
            'max_tokens': 10
        },
        timeout=10
    )
    
    if response.status_code == 200:
        print("[OK] OpenAI API connection successful!")
        result = response.json()
        message = result['choices'][0]['message']['content']
        print(f"[OK] Test response: {message}")
    else:
        print(f"[ERROR] OpenAI API returned status {response.status_code}")
        print(f"Response: {response.text}")
        
except Exception as e:
    print(f"[ERROR] OpenAI test failed: {e}")
    import traceback
    traceback.print_exc()

# Test Flask
try:
    from flask import Flask
    from flask_cors import CORS
    print("[OK] Flask modules imported")
except Exception as e:
    print(f"[ERROR] Flask import failed: {e}")

print("=" * 60)
print("Configuration test complete!")
print("=" * 60)
