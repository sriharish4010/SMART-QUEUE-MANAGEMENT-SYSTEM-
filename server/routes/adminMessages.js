const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const notificationService = require('../services/notificationService');
const { verifyToken, authorizeRole } = require('../middleware/auth');

// Send manual message (Admin only)
router.post('/messages/send', verifyToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { type, recipient, subject, content } = req.body;
    
    if (!type || !recipient || !content) {
      return res.status(400).json({ message: 'Type, recipient, and content are required' });
    }

    if (type === 'email' && !subject) {
      return res.status(400).json({ message: 'Subject is required for emails' });
    }

    let result;
    
    if (type === 'sms') {
      result = await notificationService.sendSMS(recipient, content, {
        manualSend: true,
        sentBy: req.user.userId
      });
    } else if (type === 'email') {
      result = await notificationService.sendEmail(recipient, subject, content, {
        manualSend: true,
        sentBy: req.user.userId
      });
    } else {
      return res.status(400).json({ message: 'Invalid message type. Use "sms" or "email"' });
    }

    res.json({ 
      message: 'Message sent successfully',
      success: result.success,
      result 
    });
  } catch (error) {
    console.error('Error sending manual message:', error);
    res.status(500).json({ message: 'Failed to send message', error: error.message });
  }
});

// Get all messages (Admin only)
router.get('/messages', verifyToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { type, status, limit = 100 } = req.query;
    
    const filter = {};
    if (type) filter.type = type;
    if (status) filter.status = status;
    
    const messages = await Message.find(filter)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));
    
    res.json(messages);
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ message: 'Failed to fetch messages', error: error.message });
  }
});

// Get message statistics (Admin only)
router.get('/messages/stats', verifyToken, authorizeRole('admin'), async (req, res) => {
  try {
    const [total, byType, byStatus] = await Promise.all([
      Message.countDocuments(),
      Message.aggregate([
        { $group: { _id: '$type', count: { $sum: 1 } } }
      ]),
      Message.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ])
    ]);
    
    res.json({
      total,
      byType: byType.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      byStatus: byStatus.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {})
    });
  } catch (error) {
    console.error('Error fetching message stats:', error);
    res.status(500).json({ message: 'Failed to fetch statistics', error: error.message });
  }
});

// Resend a failed message (Admin only)
router.post('/messages/:id/resend', verifyToken, authorizeRole('admin'), async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);
    
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }
    
    console.log(`📤 Resending message ${message._id} (${message.type}) to ${message.recipient}...`);
    
    // Update status to pending for retry
    message.status = 'pending';
    message.error = null;
    await message.save();
    
    // Trigger the actual resend logic
    const notificationService = require('../services/notificationService');
    let result;
    
    if (message.type === 'sms') {
      result = await notificationService.sendSMS(
        message.recipient, 
        message.content,
        message.metadata || {}
      );
      
      if (result.success) {
        message.status = 'sent';
        message.sentAt = new Date();
        message.metadata = { ...message.metadata, messageId: result.messageId, provider: 'twilio' };
        await message.save();
        console.log(`✅ SMS resent successfully to ${message.recipient}`);
      } else {
        message.status = 'failed';
        message.error = result.error || 'Unknown error';
        await message.save();
        console.error(`❌ Failed to resend SMS to ${message.recipient}:`, result.error);
      }
      
    } else if (message.type === 'email') {
      result = await notificationService.sendEmail(
        message.recipient, 
        message.subject || 'Notification from Smart Queue', 
        message.content,
        message.metadata || {}
      );
      
      if (result.success) {
        message.status = 'sent';
        message.sentAt = new Date();
        message.metadata = { ...message.metadata, messageId: result.messageId, provider: 'smtp' };
        await message.save();
        console.log(`✅ Email resent successfully to ${message.recipient}`);
      } else {
        message.status = 'failed';
        message.error = result.error || 'Unknown error';
        await message.save();
        console.error(`❌ Failed to resend email to ${message.recipient}:`, result.error);
      }
    }
    
    // Reload the message to get updated data
    const updatedMessage = await Message.findById(req.params.id);
    
    if (updatedMessage.status === 'sent') {
      res.json({ 
        success: true,
        message: 'Message resent successfully', 
        data: updatedMessage 
      });
    } else {
      res.status(500).json({ 
        success: false,
        message: 'Failed to resend message', 
        error: updatedMessage.error,
        data: updatedMessage 
      });
    }
    
  } catch (error) {
    console.error('Error resending message:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to resend message', 
      error: error.message 
    });
  }
});

// Delete old messages (Admin only)
router.delete('/messages/cleanup', verifyToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(days));
    
    const result = await Message.deleteMany({
      createdAt: { $lt: cutoffDate },
      status: { $in: ['delivered', 'sent'] }
    });
    
    res.json({ 
      message: `Deleted ${result.deletedCount} old messages`,
      deletedCount: result.deletedCount 
    });
  } catch (error) {
    console.error('Error cleaning up messages:', error);
    res.status(500).json({ message: 'Failed to cleanup messages', error: error.message });
  }
});

module.exports = router;
