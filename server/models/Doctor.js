const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const doctorSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  specialization: {
    type: String,
    required: true
  },
  experience: {
    type: Number,
    required: true
  },
  contact: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  availableDays: [{
    type: String
  }],
  availabilityStart: {
    type: String,
    default: '08:00' // 8:00 AM
  },
  availabilityEnd: {
    type: String,
    default: '18:00' // 6:00 PM
  },
  slotDuration: {
    type: Number,
    default: 15 // 15 minutes per appointment
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    default: 'doctor'
  },
  status: {
    type: String,
    enum: ['available', 'busy', 'on-break'],
    default: 'available'
  },
  resetPasswordToken: {
    type: String
  },
  resetPasswordExpiry: {
    type: Date
  }
}, { timestamps: true });

doctorSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

doctorSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('Doctor', doctorSchema);
