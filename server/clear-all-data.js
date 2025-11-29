const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

// Import models
const Admin = require('./models/Admin');
const Doctor = require('./models/Doctor');
const Patient = require('./models/Patient');
const Appointment = require('./models/Appointment');

const clearAllData = async () => {
  try {
    console.log('\n🔄 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB!\n');

    // Count existing data
    const adminCount = await Admin.countDocuments();
    const doctorCount = await Doctor.countDocuments();
    const patientCount = await Patient.countDocuments();
    const appointmentCount = await Appointment.countDocuments();

    console.log('📊 Current Database Status:');
    console.log(`   Admins: ${adminCount}`);
    console.log(`   Doctors: ${doctorCount}`);
    console.log(`   Patients: ${patientCount}`);
    console.log(`   Appointments: ${appointmentCount}\n`);

    const totalCount = adminCount + doctorCount + patientCount + appointmentCount;

    if (totalCount === 0) {
      console.log('✅ Database is already empty. Nothing to delete.\n');
    } else {
      console.log('🗑️  Deleting all data...\n');

      // Delete all data
      const adminResult = await Admin.deleteMany({});
      const doctorResult = await Doctor.deleteMany({});
      const patientResult = await Patient.deleteMany({});
      const appointmentResult = await Appointment.deleteMany({});

      console.log('✅ Deletion Complete:');
      console.log(`   ❌ Deleted ${adminResult.deletedCount} admin(s)`);
      console.log(`   ❌ Deleted ${doctorResult.deletedCount} doctor(s)`);
      console.log(`   ❌ Deleted ${patientResult.deletedCount} patient(s)`);
      console.log(`   ❌ Deleted ${appointmentResult.deletedCount} appointment(s)\n`);

      console.log('🎉 All mock data removed successfully!\n');
    }

    console.log('📋 Final Status:');
    console.log('   Admins: 0');
    console.log('   Doctors: 0');
    console.log('   Patients: 0');
    console.log('   Appointments: 0\n');

    console.log('💡 Next Steps:');
    console.log('   - You can now create real production data');
    console.log('   - Or run create-test-data.js to recreate test accounts\n');

    mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

clearAllData();
