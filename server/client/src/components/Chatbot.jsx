import { useState, useEffect, useRef } from 'react';
import { MessageCircle, X, Send, RotateCcw, Bot, User } from 'lucide-react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [senderId, setSenderId] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    // Generate unique sender ID
    const id = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    setSenderId(id);

    // Professional AI welcome message
    setMessages([{
      text: '🤖 **Smart Queue AI - Professional Assistant**\n\nWelcome to your enterprise-grade healthcare queue management solution.\n\n🎯 **AI Capabilities:**\n• **Contextual Intelligence** - I remember our conversations\n• **Predictive Analytics** - Smart recommendations based on usage\n• **Multi-language Support** - English, Tamil, Hindi\n• **24/7 Availability** - Always here to assist\n\n🚀 **Professional Services:**\n🔐 Enterprise KYC & Security\n👤 Advanced Profile Management\n📍 AI-Powered Location Intelligence\n⚡ Real-time Queue Analytics\n🔔 Omnichannel Notifications\n👨‍💼 Executive Dashboard\n👨‍⚕️ Clinical Workflow Tools\n💻 Technical Expert Support\n\n💡 **Pro Mode Active** - Ask me anything about our enterprise healthcare solution!',
      isBot: true,
      timestamp: new Date()
    }]);
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const userMessage = {
      text: inputMessage,
      isBot: false,
      timestamp: new Date(),
      messageId: `msg_${Date.now()}`
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);

    try {
      // Enhanced request with context and analytics
      const response = await axios.post(`${API_URL}/chatbot/message`, {
        message: inputMessage,
        sender: senderId,
        context: {
          messageCount: messages.length,
          timestamp: new Date().toISOString(),
          userAgent: navigator.userAgent,
          sessionDuration: Date.now() - (messages[0]?.timestamp || Date.now())
        },
        metadata: {
          platform: 'web',
          version: '2.0.0',
          mode: 'professional'
        }
      });

      if (response.data.success && response.data.responses.length > 0) {
        const botMessages = response.data.responses.map(resp => ({
          text: resp.text || resp.custom?.text || 'No response',
          isBot: true,
          timestamp: new Date()
        }));

        setMessages(prev => [...prev, ...botMessages]);
      } else {
        // Fallback message
        setMessages(prev => [...prev, {
          text: 'I apologize, but I couldn\'t process that request. Please try again.',
          isBot: true,
          timestamp: new Date()
        }]);
      }
    } catch (error) {
      console.error('Chatbot error:', error);
      setMessages(prev => [...prev, {
        text: 'Sorry, I\'m having trouble connecting. Please try again later or contact support.',
        isBot: true,
        timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const resetConversation = async () => {
    try {
      await axios.post(`${API_URL}/chatbot/reset`, { sender: senderId });
      setMessages([{
        text: '🔄 Conversation reset. How can I help you?',
        isBot: true,
        timestamp: new Date()
      }]);
    } catch (error) {
      console.error('Reset error:', error);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const quickActions = [
    { label: '🎯 Queue Analytics', message: 'Show me advanced queue analytics and predictions' },
    { label: '🔐 Enterprise KYC', message: 'Explain enterprise KYC verification process' },
    { label: '📊 Performance Metrics', message: 'Show system performance and efficiency metrics' },
    { label: '🧠 AI Features', message: 'What AI capabilities does this system have?' },
    { label: '👨‍💼 Admin Intelligence', message: 'Tell me about advanced admin features' },
    { label: '📍 Location AI', message: 'How does location-based intelligence work?' },
    { label: '🔔 Smart Notifications', message: 'Explain the intelligent notification system' },
    { label: '👨‍⚕️ Clinical Tools', message: 'Show me professional clinical workflow features' },
    { label: '💻 Technical Architecture', message: 'Explain the enterprise technical architecture' },
    { label: '🛡️ Security & Compliance', message: 'What are the security and compliance features?' },
    { label: '📈 Business Intelligence', message: 'Show me business analytics and insights' },
    { label: '🚀 Innovation Features', message: 'What makes this system innovative?' }
  ];

  return (
    <>
      {/* Chatbot Toggle Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-4 rounded-full shadow-2xl hover:scale-110 transform transition-all duration-300 z-50 group"
          aria-label="Open chatbot"
        >
          <MessageCircle className="w-7 h-7" />
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center animate-pulse">
            AI
          </span>
        </button>
      )}

      {/* Chatbot Window */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 w-96 h-[600px] bg-white rounded-2xl shadow-2xl flex flex-col z-50 border border-gray-200">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-4 rounded-t-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <Bot className="w-8 h-8" />
                <span className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-400 rounded-full border-2 border-white"></span>
              </div>
              <div>
                <h3 className="font-bold text-lg">Smart Queue AI</h3>
                <p className="text-xs text-blue-100">Rasa + GPT Hybrid</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={resetConversation}
                className="hover:bg-white/20 p-2 rounded-lg transition"
                title="Reset conversation"
              >
                <RotateCcw className="w-5 h-5" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="hover:bg-white/20 p-2 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex items-start gap-2 ${message.isBot ? '' : 'flex-row-reverse'}`}
              >
                <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                  message.isBot ? 'bg-blue-100 text-blue-600' : 'bg-indigo-100 text-indigo-600'
                }`}>
                  {message.isBot ? <Bot className="w-5 h-5" /> : <User className="w-5 h-5" />}
                </div>
                <div className={`max-w-[75%] ${message.isBot ? '' : 'text-right'}`}>
                  <div className={`inline-block p-3 rounded-2xl ${
                    message.isBot
                      ? 'bg-white text-gray-800 border border-gray-200'
                      : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
                  }`}>
                    <p className="text-sm whitespace-pre-wrap">{message.text}</p>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex items-start gap-2">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-blue-600" />
                </div>
                <div className="bg-white border border-gray-200 p-3 rounded-2xl">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"></span>
                    <span className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></span>
                    <span className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Actions */}
          {messages.length === 1 && !isLoading && (
            <div className="p-3 bg-white border-t border-gray-200">
              <p className="text-xs text-gray-600 mb-2 font-semibold">Quick Actions:</p>
              <div className="grid grid-cols-2 gap-2">
                {quickActions.map((action, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      setInputMessage(action.message);
                      setTimeout(() => sendMessage(), 100);
                    }}
                    className="text-xs bg-blue-50 hover:bg-blue-100 text-blue-700 px-3 py-2 rounded-lg transition border border-blue-200"
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input Area */}
          <div className="p-4 bg-white border-t border-gray-200 rounded-b-2xl">
            <div className="flex gap-2">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type your message..."
                className="flex-1 px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={isLoading}
              />
              <button
                onClick={sendMessage}
                disabled={isLoading || !inputMessage.trim()}
                className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-2 rounded-xl hover:from-blue-700 hover:to-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-2 text-center">
              🤖 Powered by Rasa + OpenAI GPT
            </p>
          </div>
        </div>
      )}
    </>
  );
}
