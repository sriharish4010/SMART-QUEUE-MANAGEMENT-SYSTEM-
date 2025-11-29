const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

// Import models
const Appointment = require('./models/Appointment');

const clearAllAppointments = async () => {
  try {
    console.log('\n🔄 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB!\n');

    // Count existing appointments
    const count = await Appointment.countDocuments();
    console.log(`📊 Found ${count} appointment(s) in database\n`);

    if (count === 0) {
      console.log('✅ No appointments to delete. Database is already clean.\n');
    } else {
      // Delete all appointments
      const result = await Appointment.deleteMany({});
      console.log(`🗑️  Deleted ${result.deletedCount} appointment(s)\n`);
      console.log('✅ All mock appointments removed successfully!\n');
    }

    console.log('📋 Current Status:');
    console.log('   Appointments: 0');
    console.log('   Patient Locations tab will now show: "No active patients"\n');

    mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

clearAllAppointments();
