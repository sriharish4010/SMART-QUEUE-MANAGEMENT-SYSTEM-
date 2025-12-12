const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const patientSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  age: {
    type: Number,
    required: true
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other'],
    required: true
  },
  place: {
    type: String,
    required: true
  },
  phone: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true
  },
  aadhaarNumber: {
    type: String,
    required: true,
    unique: true,
    validate: {
      validator: function(v) {
        // Aadhaar number should be 12 digits
        return /^[0-9]{12}$/.test(v);
      },
      message: props => `${props.value} is not a valid Aadhaar number! It should be 12 digits.`
    }
  },
  kycVerified: {
    type: Boolean,
    default: false
  },
  kycVerificationDate: {
    type: Date
  },
  aadhaarOtp: {
    type: String
  },
  aadhaarOtpExpiry: {
    type: Date
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    default: 'patient'
  },
  resetPasswordToken: {
    type: String
  },
  resetPasswordExpiry: {
    type: Date
  }
}, { timestamps: true });

patientSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

patientSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('Patient', patientSchema);
