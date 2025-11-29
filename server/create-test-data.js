const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const bcrypt = require('bcryptjs');

dotenv.config({ path: path.join(__dirname, '.env') });

// Import models
const Admin = require('./models/Admin');
const Doctor = require('./models/Doctor');
const Patient = require('./models/Patient');

const createTestData = async () => {
  try {
    console.log('\n🔄 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB!\n');

    // Check if data already exists
    const adminCount = await Admin.countDocuments();
    const doctorCount = await Doctor.countDocuments();
    const patientCount = await Patient.countDocuments();

    console.log('📊 Current Database Status:');
    console.log(`   Admins: ${adminCount}`);
    console.log(`   Doctors: ${doctorCount}`);
    console.log(`   Patients: ${patientCount}\n`);

    if (adminCount === 0 && doctorCount === 0 && patientCount === 0) {
      console.log('🆕 Creating test accounts...\n');

      // Create test admin
      const testAdmin = new Admin({
        username: 'admin',
        email: 'admin@hospital.com',
        password: 'admin123',
        hospitalCode: 'HOSP001'
      });
      await testAdmin.save();
      console.log('✅ Admin created: admin@hospital.com / admin123');

      // Create test doctor
      const testDoctor = new Doctor({
        name: 'Dr. Sarah Johnson',
        email: 'doctor@hospital.com',
        password: 'doctor123',
        contact: '9876543210',
        specialization: 'Cardiology',
        experience: 10,
        availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
      });
      await testDoctor.save();
      console.log('✅ Doctor created: doctor@hospital.com / doctor123');

      // Create test patient
      const testPatient = new Patient({
        name: 'John Smith',
        email: 'patient@hospital.com',
        password: 'patient123',
        phone: '5551234567',
        age: 35,
        gender: 'male',
        place: 'New York'
      });
      await testPatient.save();
      console.log('✅ Patient created: patient@hospital.com / patient123');

      // Create additional patient with your email
      const testPatient2 = new Patient({
        name: 'Harish S',
        email: 'shharish0123@gmail.com',
        password: '1234',
        phone: '9876543210',
        age: 25,
        gender: 'male',
        place: 'Chennai'
      });
      await testPatient2.save();
      console.log('✅ Patient created: shharish0123@gmail.com / 1234');

      console.log('\n🎉 Test data created successfully!\n');
      console.log('📝 Login Credentials:');
      console.log('   Admin:   admin@hospital.com      / admin123');
      console.log('   Doctor:  doctor@hospital.com     / doctor123');
      console.log('   Patient: patient@hospital.com    / patient123');
      console.log('   Patient: shharish0123@gmail.com  / 1234\n');
    } else {
      console.log('ℹ️  Database already has data.');
      console.log('   Deleting existing data and recreating...\n');
      
      await Admin.deleteMany({});
      await Doctor.deleteMany({});
      await Patient.deleteMany({});
      
      // Create test admin
      const testAdmin = new Admin({
        username: 'admin',
        email: 'admin@hospital.com',
        password: 'admin123',
        hospitalCode: 'HOSP001'
      });
      await testAdmin.save();
      console.log('✅ Admin created: admin@hospital.com / admin123');

      // Create test doctor
      const testDoctor = new Doctor({
        name: 'Dr. Sarah Johnson',
        email: 'doctor@hospital.com',
        password: 'doctor123',
        contact: '9876543210',
        specialization: 'Cardiology',
        experience: 10,
        availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
      });
      await testDoctor.save();
      console.log('✅ Doctor created: doctor@hospital.com / doctor123');

      // Create test patient
      const testPatient = new Patient({
        name: 'John Smith',
        email: 'patient@hospital.com',
        password: 'patient123',
        phone: '5551234567',
        age: 35,
        gender: 'male',
        place: 'New York'
      });
      await testPatient.save();
      console.log('✅ Patient created: patient@hospital.com / patient123');

      // Create additional patient with your email
      const testPatient2 = new Patient({
        name: 'Harish S',
        email: 'shharish0123@gmail.com',
        password: '1234',
        phone: '9876543210',
        age: 25,
        gender: 'male',
        place: 'Chennai'
      });
      await testPatient2.save();
      console.log('✅ Patient created: shharish0123@gmail.com / 1234');

      console.log('\n🎉 Test data recreated successfully!\n');
      console.log('📝 Login Credentials:');
      console.log('   Admin:   admin@hospital.com      / admin123');
      console.log('   Doctor:  doctor@hospital.com     / doctor123');
      console.log('   Patient: patient@hospital.com    / patient123');
      console.log('   Patient: shharish0123@gmail.com  / 1234\n');
    }

    console.log('✅ Database is ready to use!');
    console.log('🌐 Open http://localhost:5176/ to start using the app!\n');

    mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

createTestData();
