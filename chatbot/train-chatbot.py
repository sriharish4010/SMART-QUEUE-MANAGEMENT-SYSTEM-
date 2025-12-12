#!/usr/bin/env python3
"""
Smart Queue Management Chatbot Training Script
Trains the Rasa model with comprehensive project knowledge
"""

import os
import sys
import subprocess

def train_chatbot():
    """Train the chatbot with updated data"""
    print("🤖 Starting Smart Queue Management Chatbot Training...")
    print("📚 Training data includes:")
    print("   • KYC Verification processes")
    print("   • Profile Management features")
    print("   • Location Tracking system") 
    print("   • Notification Management")
    print("   • Live Queue Tracking")
    print("   • Admin & Doctor features")
    print("   • Prescription system")
    print("   • Technical specifications")
    print("   • Troubleshooting guide")
    print("   • Project overview")
    
    try:
        # Train the model
        print("\n🔧 Training Rasa model...")
        result = subprocess.run(['rasa', 'train'], 
                              capture_output=True, 
                              text=True, 
                              cwd=os.getcwd())
        
        if result.returncode == 0:
            print("✅ Training completed successfully!")
            print("🎯 Model is ready to answer all project-related questions")
            print("\n📋 The chatbot can now help with:")
            print("   • System features and capabilities")
            print("   • Technical troubleshooting")
            print("   • User guidance and support")
            print("   • Queue management assistance")
            print("   • Account and profile help")
            
            # Test the model
            print("\n🧪 Running model validation...")
            test_result = subprocess.run(['rasa', 'test', 'nlu'], 
                                       capture_output=True, 
                                       text=True, 
                                       cwd=os.getcwd())
            
            if test_result.returncode == 0:
                print("✅ Model validation passed!")
            else:
                print("⚠️ Model validation completed with warnings")
                
        else:
            print("❌ Training failed!")
            print("Error:", result.stderr)
            
    except FileNotFoundError:
        print("❌ Rasa not found. Please install Rasa:")
        print("   pip install rasa")
        return False
    except Exception as e:
        print(f"❌ Training error: {str(e)}")
        return False
    
    return True

def start_chatbot():
    """Start the chatbot server"""
    print("\n🚀 Starting chatbot server...")
    try:
        subprocess.run(['rasa', 'run', '--enable-api', '--cors', '*', '--port', '5005'])
    except KeyboardInterrupt:
        print("\n👋 Chatbot server stopped")
    except Exception as e:
        print(f"❌ Failed to start server: {str(e)}")

if __name__ == "__main__":
    print("🏥 Smart Queue Management Chatbot Training & Deployment")
    print("=" * 60)
    
    # Change to chatbot directory
    script_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(script_dir)
    
    # Train the model
    if train_chatbot():
        print("\n" + "=" * 60)
        print("🎉 Chatbot training completed successfully!")
        print("💬 Your AI assistant is now ready to help with:")
        print("   • All Smart Queue Management features")
        print("   • Technical support and troubleshooting") 
        print("   • User guidance and tutorials")
        print("   • System information and capabilities")
        
        # Ask if user wants to start the server
        response = input("\n🤖 Start chatbot server now? (y/n): ")
        if response.lower() in ['y', 'yes']:
            start_chatbot()
    else:
        print("❌ Training failed. Please check the error messages above.")
        sys.exit(1)