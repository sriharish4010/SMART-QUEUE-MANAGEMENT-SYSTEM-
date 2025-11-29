const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true
  },
  doctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor',
    required: true
  },
  tokenNumber: {
    type: String,
    required: true
    // Removed unique: true - will use compound index instead
  },
  date: {
    type: Date,
    required: true
  },
  timeSlot: {
    type: String,
    default: 'All Day'
  },
  description: {
    type: String
  },
  status: {
    type: String,
    enum: ['scheduled', 'waiting', 'in-progress', 'completed', 'cancelled'],
    default: 'scheduled'
  },
  queuePosition: {
    type: Number
  },
  estimatedWaitTime: {
    type: Number // in minutes
  },
  arrivalNotified: {
    type: Boolean,
    default: false
  },
  arrivedAt: {
    type: Date
  },
  reminderSent: {
    type: Boolean,
    default: false
  },
  reminderSentAt: {
    type: Date
  },
  thirtyMinReminderSent: {
    type: Boolean,
    default: false
  },
  thirtyMinReminderSentAt: {
    type: Date
  },
  yourTurnNotified: {
    type: Boolean,
    default: false
  },
  locationChecked: {
    type: Boolean,
    default: false
  },
  locationCheckResult: {
    type: String,
    enum: ['within_range', 'too_far', 'no_location_data', 'not_checked'],
    default: 'not_checked'
  },
  locationCheckDistance: {
    type: Number // distance in meters at time of check
  },
  skippedReason: {
    type: String
  }
}, { timestamps: true });

// Create compound index to ensure token number is unique per doctor per date
appointmentSchema.index({ doctor: 1, date: 1, tokenNumber: 1 }, { unique: true });

module.exports = mongoose.model('Appointment', appointmentSchema);
