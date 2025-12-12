const mongoose = require('mongoose');
const Prescription = require('./models/Prescription');

async function clearPrescriptions() {
  try {
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect('mongodb://localhost:27017/smart_queue_management');
    console.log('✅ Connected to MongoDB!');

    console.log('🗑️ Deleting all prescriptions...');
    const result = await Prescription.deleteMany({});
    console.log(`✅ Deleted ${result.deletedCount} prescription records`);

    console.log('✅ All prescriptions cleared successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error clearing prescriptions:', error);
    process.exit(1);
  }
}

clearPrescriptions();