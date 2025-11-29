const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

// Import models
const Doctor = require('./models/Doctor');
const Patient = require('./models/Patient');
const Appointment = require('./models/Appointment');

const createTestAppointments = async () => {
  try {
    console.log('\n🔄 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB!\n');

    // Get existing doctor and patients
    const doctor = await Doctor.findOne({ email: 'doctor@hospital.com' });
    const patients = await Patient.find().limit(4);

    if (!doctor) {
      console.log('❌ No doctor found. Please run create-test-data.js first.');
      process.exit(1);
    }

    if (patients.length === 0) {
      console.log('❌ No patients found. Please run create-test-data.js first.');
      process.exit(1);
    }

    console.log(`✅ Found doctor: ${doctor.name}`);
    console.log(`✅ Found ${patients.length} patient(s)\n`);

    // Delete existing appointments
    await Appointment.deleteMany({});
    console.log('🗑️  Cleared existing appointments\n');

    // Create appointments for today and tomorrow
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const appointments = [];
    
    // Create 5 scheduled appointments for today (so location tracking shows them)
    for (let i = 0; i < 5; i++) {
      const patient = patients[i % patients.length];
      const appointmentTime = new Date(today);
      appointmentTime.setHours(9 + i, 0, 0, 0); // 9 AM, 10 AM, 11 AM, etc.
      
      const hour = 9 + i;
      const nextHour = 10 + i;
      const timeSlot = `${hour}:00 - ${nextHour}:00`;

      const appointment = new Appointment({
        patient: patient._id,
        doctor: doctor._id,
        date: appointmentTime,
        tokenNumber: String(i + 1),
        timeSlot: timeSlot,
        status: 'waiting', // Changed to waiting so it shows in queue
        description: `Regular checkup appointment ${i + 1}`,
        queuePosition: i + 1
      });

      await appointment.save();
      appointments.push(appointment);
      
      console.log(`✅ Created appointment #${i + 1}:`);
      console.log(`   Patient: ${patient.name}`);
      console.log(`   Doctor: ${doctor.name}`);
      console.log(`   Time: ${appointmentTime.toLocaleString()}`);
      console.log(`   Time Slot: ${timeSlot}`);
      console.log(`   Status: scheduled`);
      console.log(`   Queue Position: ${i + 1}\n`);
    }

    // Create 3 more scheduled appointments for tomorrow
    for (let i = 0; i < 3; i++) {
      const patient = patients[i % patients.length];
      const appointmentTime = new Date(tomorrow);
      appointmentTime.setHours(9 + i, 0, 0, 0);
      
      const hour = 9 + i;
      const nextHour = 10 + i;
      const timeSlot = `${hour}:00 - ${nextHour}:00`;

      const appointment = new Appointment({
        patient: patient._id,
        doctor: doctor._id,
        date: appointmentTime,
        tokenNumber: String(i + 6),
        timeSlot: timeSlot,
        status: 'scheduled',
        description: `Follow-up appointment ${i + 6}`,
        queuePosition: i + 1
      });

      await appointment.save();
      appointments.push(appointment);
      
      console.log(`✅ Created appointment #${i + 6}:`);
      console.log(`   Patient: ${patient.name}`);
      console.log(`   Time: ${appointmentTime.toLocaleString()}`);
      console.log(`   Time Slot: ${timeSlot}`);
      console.log(`   Status: scheduled\n`);
    }

    console.log('🎉 Test appointments created successfully!\n');
    console.log('📊 Summary:');
    console.log(`   Total appointments: ${appointments.length}`);
    console.log(`   Today's appointments: 5 (will show in location tracking)`);
    console.log(`   Tomorrow's appointments: 3\n`);
    console.log('📍 Location Tracking:');
    console.log('   The Patient Locations tab should now show the first 5 patients');
    console.log('   (those within the next 5 tokens in the queue)\n');
    console.log('🌐 Next steps:');
    console.log('   1. Refresh the Admin Dashboard');
    console.log('   2. Click on "📍 Patient Locations" tab');
    console.log('   3. You should see 5 patient cards (may show "Location not started")\n');

    mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
    process.exit(1);
  }
};

createTestAppointments();
