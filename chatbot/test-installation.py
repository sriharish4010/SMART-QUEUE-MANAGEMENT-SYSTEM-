"""
Quick Test Script for Lightweight Chatbot
Tests installation and basic functionality
"""

import sys
import importlib

def test_imports():
    """Test if all required packages are installed"""
    print("🔍 Testing Python package imports...\n")
    
    required_packages = {
        'flask': 'Flask web framework',
        'flask_cors': 'Flask CORS extension',
        'openai': 'OpenAI API client',
        'requests': 'HTTP library',
        'dotenv': 'Environment variables loader'
    }
    
    all_installed = True
    
    for package, description in required_packages.items():
        try:
            importlib.import_module(package)
            print(f"✅ {package:15} - {description}")
        except ImportError:
            print(f"❌ {package:15} - {description} - NOT INSTALLED")
            all_installed = False
    
    print()
    return all_installed

def test_python_version():
    """Test Python version"""
    print("🐍 Checking Python version...\n")
    
    version = sys.version_info
    version_str = f"{version.major}.{version.minor}.{version.micro}"
    
    if version.major >= 3 and version.minor >= 7:
        print(f"✅ Python {version_str} (Compatible)")
    else:
        print(f"❌ Python {version_str} (Requires 3.7+)")
        return False
    
    print()
    return True

def test_env_file():
    """Check if .env file exists"""
    print("📄 Checking configuration files...\n")
    
    import os
    
    env_exists = os.path.exists('.env')
    env_example_exists = os.path.exists('.env.example')
    
    if env_exists:
        print("✅ .env file found")
        
        # Try to load and check for API key
        from dotenv import load_dotenv
        load_dotenv()
        
        api_key = os.getenv('OPENAI_API_KEY', '')
        if api_key and api_key != 'sk-your-api-key-here':
            print("✅ OPENAI_API_KEY is configured")
        else:
            print("⚠️  OPENAI_API_KEY not set (required for chatbot to work)")
    else:
        print("⚠️  .env file not found")
        if env_example_exists:
            print("💡 Copy .env.example to .env and add your OpenAI API key")
        else:
            print("❌ .env.example also missing")
    
    print()

def test_chatbot_file():
    """Check if chatbot server file exists"""
    print("🤖 Checking chatbot files...\n")
    
    import os
    
    files_to_check = [
        ('lightweight-chatbot.py', 'Main chatbot server'),
        ('requirements-lightweight.txt', 'Dependencies list'),
        ('.env.example', 'Configuration template')
    ]
    
    all_present = True
    
    for filename, description in files_to_check:
        if os.path.exists(filename):
            print(f"✅ {filename:30} - {description}")
        else:
            print(f"❌ {filename:30} - {description}")
            all_present = False
    
    print()
    return all_present

def test_port_availability():
    """Check if port 5005 is available"""
    print("🔌 Checking port availability...\n")
    
    import socket
    
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        result = sock.connect_ex(('localhost', 5005))
        sock.close()
        
        if result == 0:
            print("⚠️  Port 5005 is already in use")
            print("💡 Stop any running chatbot server or use a different port")
            return False
        else:
            print("✅ Port 5005 is available")
            return True
    except Exception as e:
        print(f"⚠️  Could not check port: {e}")
        return True
    
    print()

def main():
    """Run all tests"""
    print("=" * 60)
    print("  Lightweight Chatbot - Installation Test")
    print("=" * 60)
    print()
    
    results = []
    
    # Test Python version
    results.append(("Python Version", test_python_version()))
    
    # Test package imports
    results.append(("Package Imports", test_imports()))
    
    # Test files
    results.append(("Chatbot Files", test_chatbot_file()))
    
    # Test configuration
    test_env_file()
    
    # Test port
    results.append(("Port 5005", test_port_availability()))
    
    # Summary
    print("=" * 60)
    print("  Test Summary")
    print("=" * 60)
    print()
    
    all_passed = all(result for _, result in results)
    
    for test_name, result in results:
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{status:10} {test_name}")
    
    print()
    
    if all_passed:
        print("🎉 All tests passed! You're ready to start the chatbot.")
        print()
        print("Next steps:")
        print("1. Make sure .env file has your OPENAI_API_KEY")
        print("2. Run: python lightweight-chatbot.py")
        print("3. Test with: curl http://localhost:5005/status")
    else:
        print("⚠️  Some tests failed. Please fix the issues above.")
        print()
        print("Common fixes:")
        print("- Install missing packages: pip install -r requirements-lightweight.txt")
        print("- Create .env file: Copy .env.example to .env")
        print("- Add OpenAI API key to .env file")
    
    print()
    print("=" * 60)

if __name__ == "__main__":
    main()
