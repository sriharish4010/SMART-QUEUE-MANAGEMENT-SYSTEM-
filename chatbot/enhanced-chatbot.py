#!/usr/bin/env python3
"""
Lightweight Chatbot with Enhanced Knowledge Base
Pre-trained responses for Smart Queue Management System
"""

import json
import re
from datetime import datetime

class SmartQueueChatbot:
    def __init__(self):
        self.knowledge_base = {
            # Greetings
            "greetings": ["hello", "hi", "hey", "good morning", "good evening", "namaste", "vanakkam"],
            "goodbyes": ["bye", "goodbye", "see you", "thanks bye", "exit", "quit"],
            
            # KYC Verification
            "kyc": {
                "keywords": ["kyc", "verification", "aadhaar", "verify", "identity", "document", "verhoeff"],
                "response": """🔐 **KYC Verification Process:**
✅ We use real Aadhaar verification with Verhoeff algorithm
✅ RapidAPI integration for authentic verification  
✅ Multiple fallback verification methods
✅ Your Aadhaar is validated mathematically for authenticity

📋 **Steps:** Enter Aadhaar → Real-time verification → Account creation

🔒 **Security Features:**
• Real KYC verification (not mock)
• Verhoeff checksum validation
• Government-grade authentication
• Multi-tier verification system
• Secure data handling"""
            },
            
            # Profile Management
            "profile": {
                "keywords": ["profile", "update", "change password", "edit", "settings", "account", "personal"],
                "response": """👤 **Profile Management:**
🔹 Click the profile icon (blue circle) in dashboard header
🔹 **Update Info:** Name, email, phone number
🔹 **Change Password:** Secure password update
🔹 **View Details:** Account information display

📱 **Note:** Aadhaar number cannot be changed for security reasons.

⚙️ **Profile Features:**
• Update personal information
• Change account password
• View account details  
• Tamil language support
• Real-time updates

🛡️ All changes require authentication for security!"""
            },
            
            # Location Tracking
            "location": {
                "keywords": ["location", "tracking", "gps", "proximity", "near", "distance", "live"],
                "response": """📍 **Location Tracking Features:**
🔹 **Real-time GPS tracking** for appointment optimization
🔹 **Smart queue skipping** when you're within 600m
🔹 **Live tracking indicator** in dashboard
🔹 **Pause/Resume** tracking anytime

⚡ **Benefit:** Skip ahead in queue when you're near the hospital!

🌐 **Location Services:**
• GPS-based queue management
• Proximity detection (600m radius)
• Automatic token advancement
• Location-based notifications
• Privacy-controlled tracking

🎯 **Smart Feature:** Closer to hospital = Better queue position!"""
            },
            
            # Queue Management
            "queue": {
                "keywords": ["queue", "token", "position", "waiting", "line", "status", "number"],
                "response": """⚡ **Live Queue Tracking:**
🔹 **Real-time Updates:** Queue position refreshes every 10 seconds
🔹 **Live Indicator:** Green pulsing dot shows active tracking
🔹 **Pause/Resume:** Control tracking with one click
🔹 **Estimated Wait Time:** Dynamic calculations

🚀 **Always stay informed about your queue status!**

📊 **Queue Features:**
• Real-time position updates
• Smart queue skipping
• Estimated wait times
• Token management
• Priority handling"""
            },
            
            # Notifications
            "notifications": {
                "keywords": ["notification", "alert", "sms", "email", "reminder", "message", "bell"],
                "response": """🔔 **Notification System:**
📱 **SMS Alerts:** Appointment reminders, status updates
📧 **Email Notifications:** Appointment confirmations
🔔 **Push Notifications:** Real-time queue updates
📍 **Location-based Alerts:** Proximity notifications

⚙️ Customize notification preferences in settings!

📢 **Alert Features:**
• Appointment reminder (30 mins before)
• Queue position updates
• Doctor availability notifications
• Prescription ready alerts
• Emergency announcements

🔕 You can enable/disable specific notification types."""
            },
            
            # Admin Features
            "admin": {
                "keywords": ["admin", "administrator", "manage", "control", "dashboard", "management"],
                "response": """👨‍💼 **Admin Dashboard Features:**
🔹 **Token Management:** Create, modify, skip tokens
🔹 **Queue Control:** Manage patient flow
🔹 **Doctor Scheduling:** Manage appointments
🔹 **Analytics:** Queue statistics and reports
🔹 **Broadcast Messages:** Announcements to patients
🔹 **Location Tracking:** Monitor patient proximity

🛡️ **Access:** Admin credentials required

📊 **Analytics Features:**
• Patient flow statistics
• Queue performance metrics
• Doctor utilization reports
• System usage analytics"""
            },
            
            # Doctor Features
            "doctor": {
                "keywords": ["doctor", "physician", "consultation", "appointment", "medical", "prescription"],
                "response": """👨‍⚕️ **Doctor Portal Features:**
🔹 **Call Next Patient:** Queue management
🔹 **Appointment Management:** View, modify schedules
🔹 **Patient History:** Access medical records
🔹 **Prescription Management:** Digital prescriptions
🔹 **Availability Settings:** Manage consultation times

🩺 **Specialized interface for medical professionals**

💊 **Prescription System:**
• Digital prescription creation
• Medication tracking
• History access
• Email integration
• Doctor dashboard integration"""
            },
            
            # Technical Details
            "technical": {
                "keywords": ["technology", "tech", "stack", "database", "programming", "framework", "architecture"],
                "response": """💻 **Technology Stack:**

**Frontend:** React 18 + Vite + Tailwind CSS
**Backend:** Node.js + Express.js
**Database:** MongoDB + Mongoose
**Authentication:** JWT + bcrypt
**Real-time:** Socket.IO
**KYC:** RapidAPI + Verhoeff Algorithm
**Location:** GPS Integration
**SMS/Email:** Twilio + Nodemailer
**Chatbot:** Enhanced AI Assistant

🔧 **Modern, scalable, and secure architecture!**

🏗️ **System Architecture:**
• Microservices design
• RESTful API architecture
• Real-time communication
• Secure authentication
• Scalable database design"""
            },
            
            # Project Overview
            "project": {
                "keywords": ["project", "system", "overview", "smart queue", "sqm", "features", "about"],
                "response": """🏥 **Smart Queue Management System (SQM):**

🎯 **Purpose:** Eliminate hospital waiting time with intelligent queue management

✨ **Key Features:**
• Real KYC verification with Aadhaar
• GPS-based smart queue skipping
• Real-time queue tracking
• Multi-role system (Patient/Doctor/Admin)
• Digital prescription management
• Live notifications and alerts
• AI-powered chatbot assistance
• Multi-language support (English/Tamil)

🚀 **Result:** Efficient, transparent, and user-friendly hospital experience!

💡 **Innovation:** First hospital queue system with GPS-based smart positioning"""
            },
            
            # Troubleshooting
            "troubleshooting": {
                "keywords": ["error", "problem", "issue", "bug", "not working", "help", "fix", "trouble"],
                "response": """🛠️ **Common Issues & Solutions:**

❌ **Login Issues:** Clear browser cache, check credentials
❌ **KYC Verification Failed:** Ensure valid Aadhaar number
❌ **Location Not Working:** Enable GPS permissions
❌ **Notifications Not Received:** Check notification settings
❌ **Queue Not Updating:** Refresh page or restart app
❌ **Profile Update Failed:** Check internet connection
❌ **Password Change Issues:** Verify current password

💡 **General Fixes:**
• Clear browser cache and cookies
• Refresh the application
• Check internet connection
• Enable required permissions
• Update your browser

🆘 **Still need help?** Contact system admin or try refreshing the application."""
            }
        }
        
    def get_response(self, user_input):
        """Generate response based on user input"""
        user_input = user_input.lower().strip()
        
        # Handle greetings
        if any(word in user_input for word in self.knowledge_base["greetings"]):
            return """👋 Hello! Welcome to Smart Queue Management System. 

I'm your AI assistant trained to help with ALL aspects of our system:

🔐 KYC Verification & Security
👤 Profile Management  
📍 Location Tracking
🔔 Notifications & Alerts
⚡ Live Queue Tracking
👨‍💼 Admin Features
👨‍⚕️ Doctor Portal
💻 Technical Support
🛠️ Troubleshooting

How can I help you today? Just ask me anything about the system!"""
        
        # Handle goodbyes
        if any(word in user_input for word in self.knowledge_base["goodbyes"]):
            return "👋 Thank you for using Smart Queue Management System! Have a great day! 🏥✨"
        
        # Check knowledge base categories
        for category, data in self.knowledge_base.items():
            if isinstance(data, dict) and "keywords" in data:
                if any(keyword in user_input for keyword in data["keywords"]):
                    return data["response"]
        
        # Fallback response
        return """🤖 **I can help you with:**

🔐 **KYC Verification** - Real Aadhaar verification process
👤 **Profile Management** - Update info, change password  
📍 **Location Tracking** - GPS-based smart queue features
🔔 **Notifications** - SMS, email, push notifications
⚡ **Queue Management** - Real-time tracking, token status
👨‍💼 **Admin Features** - Management dashboard, controls
👨‍⚕️ **Doctor Portal** - Medical professional interface
💻 **Technical Details** - System architecture, technology
🛠️ **Troubleshooting** - Common issues and solutions
🏥 **Project Overview** - System features and capabilities

Please ask me about any of these topics, or try keywords like:
"KYC", "profile", "location", "queue", "notifications", "admin", "doctor", "technical", "help"

What would you like to know about the Smart Queue Management System?"""

def main():
    """Run the enhanced chatbot"""
    print("🏥 Smart Queue Management System - AI Assistant")
    print("=" * 60)
    print("🤖 I'm trained to answer ALL questions about our system!")
    print("💬 Ask me about features, technical details, troubleshooting, and more...")
    print("📝 Type 'quit' or 'exit' to end the conversation")
    print("=" * 60)
    
    chatbot = SmartQueueChatbot()
    
    while True:
        try:
            user_input = input("\n👤 You: ").strip()
            if not user_input:
                continue
                
            if user_input.lower() in ['quit', 'exit', 'bye']:
                print("\n🤖 Bot: " + chatbot.get_response("bye"))
                break
                
            response = chatbot.get_response(user_input)
            print(f"\n🤖 Bot: {response}")
            
        except KeyboardInterrupt:
            print("\n\n👋 Goodbye! Thanks for using Smart Queue Management System!")
            break
        except Exception as e:
            print(f"\n❌ Error: {e}")
            print("🔄 Please try again...")

if __name__ == "__main__":
    main()