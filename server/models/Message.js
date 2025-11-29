const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['sms', 'email', 'notification'],
    required: true
  },
  recipient: {
    type: String,
    required: true
  },
  recipientName: String,
  recipientId: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'recipientModel'
  },
  recipientModel: {
    type: String,
    enum: ['Patient', 'Doctor', 'Admin']
  },
  subject: String,
  content: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['queued', 'pending', 'sent', 'delivered', 'failed'],
    default: 'pending'
  },
  sentAt: Date,
  deliveredAt: Date,
  error: String,
  metadata: {
    appointmentId: mongoose.Schema.Types.ObjectId,
    tokenNumber: String,
    queuePosition: Number,
    messageId: String, // Twilio or email service message ID
    provider: String // twilio, smtp, etc.
  }
}, {
  timestamps: true
});

// Indexes for efficient querying
messageSchema.index({ type: 1, status: 1 });
messageSchema.index({ recipient: 1 });
messageSchema.index({ createdAt: -1 });
messageSchema.index({ 'metadata.appointmentId': 1 });

module.exports = mongoose.model('Message', messageSchema);
