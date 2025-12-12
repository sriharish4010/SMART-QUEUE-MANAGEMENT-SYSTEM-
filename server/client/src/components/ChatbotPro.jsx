import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { FaComments, FaRobot, FaPaperPlane, FaSync, FaChartLine, FaMicrophone, FaCog } from 'react-icons/fa';
import './ChatbotPro.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const ChatbotPro = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [senderId] = useState(`user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
  const [analytics, setAnalytics] = useState(null);
  const [showQuickActions, setShowQuickActions] = useState(true);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      // Professional AI welcome message
      setMessages([{
        text: `Hi! I'm your AI healthcare assistant! 😊

I'm here to help make your hospital experience smooth and easy. You can ask me anything in plain English - no need for complicated commands!

**Try asking me things like:**
• "Book me an appointment"
• "Show me available doctors" 
• "How long is the wait?"
• "What are your hospital hours?"
• "I need help with my prescription"
• "Where are my lab results?"
• "What payment options do you have?"

I have some pretty smart features too - I can track queues in real-time, send you notifications, and even help you skip the line when you arrive at the hospital!

But don't worry about the technical stuff - just chat with me like you're talking to a helpful hospital receptionist.

**What would you like to know or do today?**`,
        isBot: true,
        timestamp: new Date()
      }]);

      // Load analytics
      loadAnalytics();
    }
  }, [isOpen, messages.length]);

  const loadAnalytics = async () => {
    try {
      const response = await axios.get(`${API_URL}/chatbot/analytics`);
      setAnalytics(response.data);
    } catch {
      console.log('Analytics not available');
    }
  };

  const quickActions = [
    // Common Healthcare Questions - Natural Style
    { label: '📅 Book appointment', message: 'I need to book an appointment with a doctor', category: 'appointment' },
    { label: '👨‍⚕️ Show doctors', message: 'Show me the available doctors and when they work', category: 'doctors' },
    { label: '🎫 How long to wait?', message: 'How long is the wait time? What\'s my queue position?', category: 'queue' },
    { label: '⏰ Hospital hours', message: 'What time does the hospital open and close?', category: 'timings' },
    { label: '💊 Need medicine help', message: 'I need help with my prescription and medicines', category: 'prescription' },
    { label: '🔬 Check lab results', message: 'Where can I see my lab test results?', category: 'reports' },
    { label: '💳 Payment options', message: 'What payment methods do you accept? How much does it cost?', category: 'payment' },
    { label: '🆘 I need help', message: 'I have a problem and need some help', category: 'support' },
    // Advanced Features - Simplified Natural Language
    { label: '📊 Queue insights', message: 'Show me detailed queue analytics and predictions', category: 'analytics' },
    { label: '🔐 Security features', message: 'Tell me about the security and verification features', category: 'security' },
    { label: '⚡ System performance', message: 'How is the system performing? Show me the stats', category: 'performance' },
    { label: '🤖 Smart features', message: 'What smart AI features does this system have?', category: 'ai' }
  ];

  const handleQuickAction = (message) => {
    setInputMessage(message);
    sendMessage(message);
    setShowQuickActions(false);
  };

  const sendMessage = async (messageToSend = inputMessage) => {
    if (!messageToSend.trim() || isLoading) return;

    const userMessage = {
      text: messageToSend,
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
        message: messageToSend,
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

      if (response.data.message) {
        const botMessage = {
          text: response.data.message,
          isBot: true,
          timestamp: new Date(),
          metadata: response.data.metadata
        };
        setMessages(prev => [...prev, botMessage]);
        
        // Update analytics if available
        if (response.data.metadata?.context?.analytics) {
          setAnalytics(prevAnalytics => ({
            ...prevAnalytics,
            systemStats: {
              ...prevAnalytics?.systemStats,
              ...response.data.metadata.context.analytics
            }
          }));
        }
      }
    } catch (error) {
      console.error('Chatbot error:', error);
      setMessages(prev => [...prev, {
        text: `Oops! Something went wrong 😅

I'm having a small technical hiccup, but don't worry - I'll be back to helping you soon!

📞 **Need help right now?**
• Call our main number: +91-1800-SMART-Q
• Email us: support@smartqueue.com
• Use live chat in your dashboard

💡 Try refreshing the page, or our support team is always here to help!`,
        isBot: true,
        timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const resetConversation = async () => {
    setMessages([]);
    setShowQuickActions(true);
    setTimeout(() => {
      setMessages([{
        text: `🔄 **Fresh Start!**

Let's start over! I'm ready to help you with anything you need.

💡 What would you like to know or do today?`,
        isBot: true,
        timestamp: new Date()
      }]);
    }, 500);
  };

  const toggleQuickActions = () => {
    setShowQuickActions(!showQuickActions);
  };

  return (
    <>
      {/* Professional AI Toggle Button */}
      <div className="fixed bottom-4 right-4 z-50">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white p-4 rounded-full shadow-xl transition-all duration-500 transform hover:scale-110 professional-pulse group"
          title="Smart Queue AI - Your Healthcare Assistant"
        >
          <div className="relative">
            <FaComments size={28} />
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full animate-ping"></div>
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full"></div>
            
            {/* Tooltip */}
            <div className="absolute bottom-full right-0 mb-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <div className="bg-black text-white text-xs rounded py-1 px-2 whitespace-nowrap">
                Your Healthcare Assistant
                <div className="absolute top-full right-2 border-l-4 border-r-4 border-t-4 border-transparent border-t-black"></div>
              </div>
            </div>
          </div>
        </button>

        {/* Professional AI Chat Window */}
        {isOpen && (
          <div className="mb-4 w-[480px] h-[650px] bg-gradient-to-br from-white to-gray-50 rounded-2xl shadow-2xl border border-gray-200 flex flex-col backdrop-blur-sm animate-slide-up">
            {/* Professional Header */}
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-5 rounded-t-2xl flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <FaRobot size={24} className="text-white" />
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
                </div>
                <div>
                  <div className="font-bold text-lg flex items-center">
                    Smart Queue AI 
                    <span className="ml-2 text-xs bg-yellow-400 text-black px-2 py-1 rounded-full">PRO</span>
                  </div>
                  <div className="text-xs opacity-90 flex items-center">
                    Your Healthcare Assistant • Online
                    {analytics && (
                      <span className="ml-2">• {analytics.performance.successRate} Success</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={toggleQuickActions}
                  className="hover:bg-white hover:bg-opacity-20 p-2 rounded-full transition-all duration-200"
                  title="Toggle Quick Actions"
                >
                  <FaCog size={16} />
                </button>
                <button
                  onClick={loadAnalytics}
                  className="hover:bg-white hover:bg-opacity-20 p-2 rounded-full transition-all duration-200"
                  title="Refresh Analytics"
                >
                  <FaChartLine size={16} />
                </button>
                <button
                  onClick={resetConversation}
                  className="hover:bg-white hover:bg-opacity-20 p-2 rounded-full transition-all duration-200"
                  title="Reset Conversation"
                >
                  <FaSync size={16} />
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="hover:bg-white hover:bg-opacity-20 p-2 rounded-full transition-all duration-200"
                  title="Close Assistant"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Enhanced Messages Display */}
            <div className="flex-1 overflow-y-auto chatbot-scroll p-5 space-y-4 bg-gradient-to-b from-gray-50 to-white">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex ${message.isBot ? 'justify-start' : 'justify-end'} animate-fade-in`}
                >
                  <div className={`flex items-start space-x-2 max-w-[380px] ${message.isBot ? '' : 'flex-row-reverse space-x-reverse'}`}>
                    {message.isBot && (
                      <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                        <FaRobot className="text-white text-sm" />
                      </div>
                    )}
                    <div
                      className={`p-4 rounded-2xl shadow-sm ${
                        message.isBot
                          ? 'bg-white border border-gray-200 text-gray-800'
                          : 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                      }`}
                    >
                      <div className="text-sm whitespace-pre-line leading-relaxed">
                        {message.text}
                      </div>
                      <div className={`text-xs mt-2 flex items-center justify-between ${
                        message.isBot ? 'text-gray-500' : 'text-blue-100'
                      }`}>
                        <span>
                          {message.timestamp.toLocaleTimeString()}
                          {message.isBot && ' • AI Assistant'}
                        </span>
                        {message.metadata?.responseTime && (
                          <span className="text-xs opacity-75">
                            {Math.round((Date.now() - message.metadata.responseTime) / 1000)}s ago
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start animate-fade-in">
                  <div className="flex items-start space-x-2">
                    <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                      <FaRobot className="text-white text-sm" />
                    </div>
                    <div className="bg-white border border-gray-200 p-4 rounded-2xl shadow-sm">
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                        <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                      </div>
                      <div className="text-xs text-gray-500 mt-2">Thinking...</div>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Professional Quick Actions Grid */}
            {showQuickActions && (
              <div className="px-5 py-3 border-t border-gray-200 bg-gradient-to-r from-blue-50 to-purple-50">
                <div className="text-xs text-gray-600 mb-2 font-medium flex items-center">
                  ✨ Quick Help Options
                  <span className="ml-auto text-blue-600 cursor-pointer" onClick={toggleQuickActions}>
                    Hide
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                  {quickActions.slice(0, 8).map((action, index) => (
                    <button
                      key={index}
                      onClick={() => handleQuickAction(action.message)}
                      className="p-2 text-xs bg-gradient-to-r from-white to-gray-50 hover:from-blue-50 hover:to-purple-50 border border-gray-200 hover:border-blue-300 rounded-lg transition-all duration-200 text-left font-medium text-gray-700 hover:text-blue-700 transform hover:scale-[1.02]"
                      disabled={isLoading}
                      title={action.message}
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Professional Input Section */}
            <div className="p-5 border-t border-gray-200 bg-white rounded-b-2xl">
              <div className="flex items-end space-x-3">
                <div className="flex-1">
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                    placeholder="Ask me about enterprise healthcare solutions..."
                    className="w-full p-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-sm"
                    disabled={isLoading}
                  />
                </div>
                <button
                  onClick={() => sendMessage()}
                  disabled={isLoading || !inputMessage.trim()}
                  className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white p-3 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105"
                  title="Send Message"
                >
                  <FaPaperPlane size={18} />
                </button>
              </div>
              <div className="text-xs text-gray-500 mt-3 text-center flex items-center justify-center space-x-4">
                <span>🤖 Powered by Enterprise AI • Version 2.0 Pro</span>
                {analytics && (
                  <span>• {analytics.systemStats.totalQueries} Queries Processed</span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>


    </>
  );
};

export default ChatbotPro;