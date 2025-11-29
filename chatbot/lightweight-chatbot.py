#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Lightweight AI Chatbot for Smart Queue Management System
- No Rasa install required
- Supports OpenAI GPT and Google Gemini
"""

import os
import sys
import json
import requests
from typing import Dict, Any, List
from dotenv import load_dotenv
from dataclasses import dataclass

# Fix Windows console encoding for emojis
if sys.platform == 'win32':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except:
        pass

# Load environment variables
load_dotenv()

# Configuration
OPENAI_API_KEY = os.getenv('OPENAI_API_KEY', '')
GEMINI_API_KEY = os.getenv('GEMINI_API_KEY', '')
CHAT_PROVIDER = (os.getenv('CHAT_PROVIDER', 'auto') or 'auto').lower()  # auto|openai|gemini
OPENAI_MODEL = os.getenv('OPENAI_MODEL', 'gpt-3.5-turbo')
GEMINI_MODEL = os.getenv('GEMINI_MODEL', 'gemini-2.5-flash')
API_BASE_URL = os.getenv('API_BASE_URL', 'http://localhost:5000/api')

# Optional import for Gemini. We'll only require it if provider is Gemini
_genai_available = False
try:
    import google.generativeai as genai  # type: ignore
    _genai_available = True
except Exception:
    _genai_available = False

# System prompt for GPT - Defines the chatbot's personality and capabilities
SYSTEM_PROMPT = """You are a helpful assistant for the Smart Queue Management System at a hospital.

Your capabilities:
1. Check token status and queue position
2. Provide estimated waiting times
3. Help find doctors by specialization
4. Check doctor availability
5. Provide hospital information (timings, location, contact)
6. Help book appointments
7. Check prescription status
8. Answer general queries about the hospital

Available API endpoints:
- GET /appointments/token/{token_number} - Check token status
- GET /appointments/patient/{patient_id} - Get patient appointments
- GET /doctors - Get all doctors
- GET /doctors/{doctor_id} - Get specific doctor
- POST /appointments - Book appointment
- DELETE /appointments/{appointment_id} - Cancel appointment
- GET /prescriptions/patient/{patient_id} - Get prescriptions

When users ask about specific data (token status, doctor info, etc.), tell them you'll check the system.
Be helpful, professional, and empathetic. Keep responses concise but informative.
"""

@dataclass
class ProviderInfo:
    name: str
    model: str


class LightweightChatbot:
    """GPT-powered chatbot without Rasa dependencies"""
    
    def __init__(self):
        self.api_key = OPENAI_API_KEY
        self.gemini_key = GEMINI_API_KEY
        self.api_base = API_BASE_URL
        self.conversation_history: Dict[str, List[Dict]] = {}
        self.gemini_chats: Dict[str, Any] = {}

        # Resolve provider
        self.provider = self._resolve_provider()
        if self.provider.name == 'gemini' and _genai_available and self.gemini_key:
            genai.configure(api_key=self.gemini_key)
    
    def _resolve_provider(self) -> ProviderInfo:
        """Decide which provider to use based on env and available keys."""
        if CHAT_PROVIDER in ('openai', 'gemini'):
            # Forced selection by env
            if CHAT_PROVIDER == 'gemini':
                return ProviderInfo('gemini', GEMINI_MODEL)
            return ProviderInfo('openai', OPENAI_MODEL)

        # auto mode: prefer OpenAI if key present; else Gemini if available
        if OPENAI_API_KEY:
            return ProviderInfo('openai', OPENAI_MODEL)
        if GEMINI_API_KEY:
            return ProviderInfo('gemini', GEMINI_MODEL)
        # default fallback
        return ProviderInfo('openai', OPENAI_MODEL)

    def get_openai_response(self, user_message: str, sender_id: str) -> str:
        """Get response from OpenAI GPT"""
        try:
            # Initialize conversation history for new users
            if sender_id not in self.conversation_history:
                self.conversation_history[sender_id] = [
                    {"role": "system", "content": SYSTEM_PROMPT}
                ]
            
            # Add user message to history
            self.conversation_history[sender_id].append({
                "role": "user",
                "content": user_message
            })
            
            # Call OpenAI API
            response = requests.post(
                'https://api.openai.com/v1/chat/completions',
                headers={
                    'Authorization': f'Bearer {self.api_key}',
                    'Content-Type': 'application/json'
                },
                json={
                    'model': OPENAI_MODEL,
                    'messages': self.conversation_history[sender_id],
                    'temperature': 0.7,
                    'max_tokens': 300
                }
            )
            
            if response.status_code == 200:
                result = response.json()
                assistant_message = result['choices'][0]['message']['content']
                
                # Add assistant response to history
                self.conversation_history[sender_id].append({
                    "role": "assistant",
                    "content": assistant_message
                })
                
                # Keep only last 10 messages to avoid token limits
                if len(self.conversation_history[sender_id]) > 20:
                    self.conversation_history[sender_id] = (
                        [self.conversation_history[sender_id][0]] +  # Keep system prompt
                        self.conversation_history[sender_id][-19:]   # Keep last 19 messages
                    )
                
                return assistant_message
            else:
                return "I'm having trouble connecting right now. Please try again in a moment."
                
        except Exception as e:
            print(f"Error getting GPT response: {e}")
            return "I apologize, but I'm experiencing technical difficulties. Please try again."

    def get_gemini_response(self, user_message: str, sender_id: str) -> str:
        """Get response from Google Gemini."""
        try:
            if not _genai_available:
                return "Gemini support is not installed. Please install google-generativeai."
            if not self.gemini_key:
                return "Gemini API key is missing. Set GEMINI_API_KEY in .env."

            # Create chat session per sender if needed
            if sender_id not in self.gemini_chats:
                model = genai.GenerativeModel(GEMINI_MODEL)
                # We seed the chat with the system prompt as assistant content
                self.gemini_chats[sender_id] = model.start_chat(history=[
                    {"role": "user", "parts": SYSTEM_PROMPT}
                ])

            chat = self.gemini_chats[sender_id]
            resp = chat.send_message(user_message)
            text = getattr(resp, 'text', None) or (resp.candidates[0].content.parts[0].text if getattr(resp, 'candidates', None) else None)
            return text or "I'm having trouble responding right now. Please try again."
        except Exception as e:
            print(f"Error getting Gemini response: {e}")
            return "I apologize, but I'm experiencing technical difficulties. Please try again."
    
    def check_token_status(self, token_number: str) -> Dict[str, Any]:
        """Check token status from backend API"""
        try:
            response = requests.get(f"{self.api_base}/appointments/token/{token_number}")
            if response.status_code == 200:
                return response.json()
            return None
        except Exception as e:
            print(f"Error checking token status: {e}")
            return None
    
    def find_doctors(self, specialization: str = None) -> List[Dict]:
        """Find doctors by specialization"""
        try:
            url = f"{self.api_base}/doctors"
            if specialization:
                url += f"?specialization={specialization}"
            
            response = requests.get(url)
            if response.status_code == 200:
                return response.json()
            return []
        except Exception as e:
            print(f"Error finding doctors: {e}")
            return []
    
    def enhance_response_with_data(self, user_message: str, sender_id: str) -> str:
        """Enhance GPT response with real data from backend"""
        # Detect if user is asking about token status
        if 'token' in user_message.lower() and 'status' in user_message.lower():
            # Try to extract token number
            import re
            token_match = re.search(r'\b\d{3,6}\b', user_message)
            if token_match:
                token_number = token_match.group()
                token_data = self.check_token_status(token_number)
                if token_data:
                    # Add context to message
                    enhanced_message = f"{user_message}\n\nSystem data: Token {token_number} - Status: {token_data.get('status')}, Queue Position: {token_data.get('queuePosition')}"
                    return self.get_ai_response_with_fallback(enhanced_message, sender_id)
        
        # Detect if user is asking about doctors
        if 'doctor' in user_message.lower() or 'specialist' in user_message.lower():
            doctors = self.find_doctors()
            if doctors:
                doctor_info = "\n".join([f"- Dr. {d.get('name')} ({d.get('specialization')})" for d in doctors[:5]])
                enhanced_message = f"{user_message}\n\nAvailable doctors:\n{doctor_info}"
                return self.get_ai_response_with_fallback(enhanced_message, sender_id)
        
        # Default: Get model response without enhancement
        return self.get_ai_response_with_fallback(user_message, sender_id)

    def get_ai_response_with_fallback(self, user_message: str, sender_id: str) -> str:
        """Get AI response with automatic fallback between providers"""
        primary_provider = self.provider.name
        
        try:
            # Try primary provider first
            if primary_provider == 'gemini':
                response = self.get_gemini_response(user_message, sender_id)
                # Check if response indicates an error
                if not response or "trouble" in response.lower() or "difficulties" in response.lower():
                    raise Exception("Primary provider failed")
                return response
            else:
                response = self.get_openai_response(user_message, sender_id)
                # Check if response indicates an error  
                if not response or "trouble" in response.lower() or "difficulties" in response.lower():
                    raise Exception("Primary provider failed")
                return response
                
        except Exception as e:
            print(f"Primary provider ({primary_provider}) failed: {e}")
            
            # Try fallback provider
            try:
                if primary_provider == 'gemini' and self.api_key:
                    print("Falling back to OpenAI...")
                    return self.get_openai_response(user_message, sender_id)
                elif primary_provider == 'openai' and self.gemini_key and _genai_available:
                    print("Falling back to Gemini...")
                    # Configure Gemini if not already done
                    if not hasattr(self, '_gemini_configured'):
                        genai.configure(api_key=self.gemini_key)
                        self._gemini_configured = True
                    return self.get_gemini_response(user_message, sender_id)
            except Exception as fallback_error:
                print(f"Fallback provider also failed: {fallback_error}")
            
            # Final fallback message
            return "I'm experiencing technical difficulties with both AI providers. Please try again later or contact support for immediate assistance."
    
    def reset_conversation(self, sender_id: str):
        """Reset conversation history for a user"""
        if sender_id in self.conversation_history:
            del self.conversation_history[sender_id]
    
    def handle_message(self, sender_id: str, message: str) -> Dict[str, Any]:
        """Main entry point for handling messages"""
        response_text = self.enhance_response_with_data(message, sender_id)
        
        return {
            "recipient_id": sender_id,
            "text": response_text
        }


# Flask server for the chatbot
if __name__ == "__main__":
    try:
        from flask import Flask, request, jsonify
        from flask_cors import CORS
        
        app = Flask(__name__)
        CORS(app)
    except Exception as e:
        print(f"[ERROR] Error importing Flask modules: {e}")
        import sys
        sys.exit(1)
    
    try:
        chatbot = LightweightChatbot()
        print("[OK] Chatbot instance created successfully")
    except Exception as e:
        print(f"[ERROR] Error creating chatbot: {e}")
        import traceback
        traceback.print_exc()
        import sys
        sys.exit(1)
    
    @app.route('/webhooks/rest/webhook', methods=['POST'])
    def webhook():
        """Rasa-compatible webhook endpoint"""
        data = request.json
        if isinstance(data, str):
            import json
            data = json.loads(data)
        
        sender_id = data.get('sender', 'user')
        message = data.get('message', '')
        
        response = chatbot.handle_message(sender_id, message)
        return jsonify([response])
    
    @app.route('/conversations/<sender_id>/reset', methods=['POST'])
    def reset_conversation(sender_id):
        """Reset conversation for a user"""
        chatbot.reset_conversation(sender_id)
        return jsonify({"status": "ok"})
    
    @app.route('/status', methods=['GET'])
    def status():
        """Health check endpoint"""
        return jsonify({
            "status": "ok",
            "provider": chatbot.provider.name,
            "model": chatbot.provider.model,
            "minimum_action_confidence": 0.0
        })
    
    @app.route('/model', methods=['GET'])
    def model_info():
        """Model information endpoint"""
        return jsonify({
            "model": "lightweight-ai-chatbot",
            "version": "1.1.0",
            "provider": chatbot.provider.name,
            "provider_model": chatbot.provider.model
        })
    
    import sys
    
    # Check for debug flag
    debug_mode = '--no-debug' not in sys.argv
    
    print("=" * 60)
    print(" Lightweight Chatbot Server Starting...")
    print("=" * 60)
    print(f" Listening on: http://localhost:5005")
    print(f" Backend API:  {API_BASE_URL}")
    print(f" Provider:     {chatbot.provider.name}")
    print(f" Model:        {chatbot.provider.model}")
    if not debug_mode:
        print(" Mode:         Production")
    else:
        print(" Mode:         Development (Debug)")
    print("=" * 60)
    
    try:
        app.run(host='0.0.0.0', port=5005, debug=debug_mode)
    except Exception as e:
        print(f"[ERROR] Error starting server: {e}")
        import traceback
        traceback.print_exc()
