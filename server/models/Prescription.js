const mongoose = require('mongoose');

const medicationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  dosage: {
    type: String,
    required: true
  },
  frequency: {
    type: String,
    required: true
  },
  duration: {
    type: String,
    required: true
  },
  instructions: {
    type: String
  }
});

const prescriptionSchema = new mongoose.Schema({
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
  appointment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Appointment'
  },
  diagnosis: {
    type: String,
    required: true
  },
  medications: [medicationSchema],
  additionalNotes: {
    type: String
  },
  followUpDate: {
    type: Date
  },
  prescriptionNumber: {
    type: String,
    unique: true
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'cancelled'],
    default: 'active'
  }
}, { timestamps: true });

// Generate prescription number before validation
prescriptionSchema.pre('validate', async function(next) {
  if (!this.prescriptionNumber) {
    try {
      const count = await mongoose.model('Prescription').countDocuments();
      const date = new Date();
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      this.prescriptionNumber = `RX-${year}${month}-${String(count + 1).padStart(5, '0')}`;
    } catch (error) {
      console.error('Error generating prescription number:', error);
    }
  }
  next();
});

module.exports = mongoose.model('Prescription', prescriptionSchema);
