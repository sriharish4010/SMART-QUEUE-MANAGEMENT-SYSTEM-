const express = require('express');
const router = express.Router();
const axios = require('axios');

// Simple chatbot responses for healthcare context
const getHealthcareResponse = (message) => {
  const lowerMessage = message.toLowerCase();
  
  // Greeting responses
  if (lowerMessage.match(/hello|hi|hey|good morning|good afternoon|good evening/)) {
    return "Hello! I'm your healthcare assistant. I can help you with information about appointments, doctors, prescriptions, and general health queries. How can I assist you today?";
  }
  
  // Appointment related
  if (lowerMessage.match(/appointment|book|schedule|doctor|visit/)) {
    return "For appointments, you can:\n• Book a new appointment through the patient dashboard\n• Check your upcoming appointments\n• View available time slots\n• Cancel or reschedule existing appointments\n\nWould you like help with any specific appointment-related task?";
  }
  
  // Prescription related
  if (lowerMessage.match(/prescription|medicine|medication|pills|drug/)) {
    return "For prescriptions, you can:\n• View your current prescriptions\n• Check prescription history\n• Request prescription renewals through your doctor\n• Download prescription PDFs\n\nPlease consult your doctor for any medication-related concerns.";
  }
  
  // Emergency
  if (lowerMessage.match(/emergency|urgent|pain|help|serious/)) {
    return "🚨 If this is a medical emergency, please call emergency services immediately or visit the nearest emergency room.\n\nFor non-emergency urgent care, please contact your doctor directly or visit an urgent care facility.";
  }
  
  // Login/Account issues
  if (lowerMessage.match(/login|password|account|forgot|reset/)) {
    return "For account issues:\n• Use the 'Forgot Password' feature on the login page\n• Check your email for verification codes\n• Ensure you're using the correct email address\n• Contact support if you need additional help";
  }
  
  // General health info
  if (lowerMessage.match(/health|symptom|sick|fever|cold|cough/)) {
    return "I can provide general information, but for medical symptoms or health concerns, please:\n• Consult with your doctor\n• Book an appointment if needed\n• Call emergency services for urgent symptoms\n\nRemember, I cannot provide medical diagnosis or treatment advice.";
  }
  
  // Polite way to handle other queries
  return "I'm here to help with healthcare-related questions about appointments, prescriptions, and using this platform. For specific medical advice, please consult with your healthcare provider. Is there anything specific I can help you with?";
};

// Rasa server configuration (fallback to simple responses if Rasa not available)
const RASA_SERVER_URL = process.env.RASA_SERVER_URL || 'http://localhost:5005';

/**
 * Chat endpoint - Send message to Rasa chatbot
 * @route POST /api/chatbot/message
 * @access Public
 */
router.post('/message', async (req, res) => {
  try {
    const { message, sender } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const senderId = sender || `user_${Date.now()}`;

    // Try to connect to Rasa first
    try {
      const rasaResponse = await axios.post(
        `${RASA_SERVER_URL}/webhooks/rest/webhook`,
        {
          sender: senderId,
          message: message
        },
        {
          headers: {
            'Content-Type': 'application/json'
          },
          timeout: 3000 // Shorter timeout for faster fallback
        }
      );

      // Extract responses from Rasa
      const botResponses = rasaResponse.data;

      return res.json({
        success: true,
        responses: botResponses,
        sender: senderId
      });

    } catch (rasaError) {
      // Rasa not available, use simple healthcare chatbot
      console.log('ℹ️ Rasa unavailable, using fallback chatbot');
      
      const fallbackResponse = getHealthcareResponse(message);
      
      return res.json({
        success: true,
        responses: [{
          text: fallbackResponse
        }],
        sender: senderId
      });
    }

  } catch (error) {
    console.error('❌ Chatbot error:', error.message);
    
    // Final fallback response
    res.status(500).json({
      success: false,
      error: 'Chatbot service unavailable',
      responses: [{
        text: "I'm having trouble connecting right now. Please try again in a moment or contact support for immediate assistance."
      }]
    });
  }
});

/**
 * Get chatbot status
 * @route GET /api/chatbot/status
 * @access Public
 */
router.get('/status', async (req, res) => {
  try {
    const response = await axios.get(`${RASA_SERVER_URL}/status`, {
      timeout: 3000
    });

    res.json({
      success: true,
      status: 'online',
      service: 'Rasa',
      details: response.data
    });
  } catch (error) {
    // Rasa unavailable, but fallback chatbot is working
    res.json({
      success: true,
      status: 'online',
      service: 'Fallback Healthcare Chatbot',
      message: 'Using built-in healthcare chatbot (Rasa unavailable)'
    });
  }
});

/**
 * Reset conversation for a user
 * @route POST /api/chatbot/reset
 * @access Public
 */
router.post('/reset', async (req, res) => {
  try {
    const { sender } = req.body;

    if (!sender) {
      return res.status(400).json({ error: 'Sender ID is required' });
    }

    // Try to trigger conversation reset in Rasa
    try {
      await axios.post(
        `${RASA_SERVER_URL}/webhooks/rest/webhook`,
        {
          sender: sender,
          message: '/restart'
        },
        {
          timeout: 3000
        }
      );
      console.log('✅ Rasa conversation reset successful');
    } catch (rasaError) {
      console.log('ℹ️ Rasa unavailable for reset, using fallback (conversation cleared locally)');
    }

    // Always return success since we're using fallback chatbot
    res.json({
      success: true,
      message: 'Conversation reset successfully'
    });

  } catch (error) {
    console.error('❌ Reset error:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to reset conversation'
    });
  }
});

/**
 * Get chatbot model info
 * @route GET /api/chatbot/model
 * @access Public
 */
router.get('/model', async (req, res) => {
  try {
    const response = await axios.get(`${RASA_SERVER_URL}/version`, {
      timeout: 3000
    });

    res.json({
      success: true,
      model: response.data,
      service: 'Rasa'
    });
  } catch (error) {
    // Return fallback chatbot info
    res.json({
      success: true,
      model: {
        name: 'Healthcare Assistant',
        version: '1.0.0',
        type: 'Rule-based Healthcare Chatbot',
        features: ['Appointments', 'Prescriptions', 'Emergency Guidance', 'Account Help']
      },
      service: 'Fallback'
    });
  }
});

module.exports = router;
