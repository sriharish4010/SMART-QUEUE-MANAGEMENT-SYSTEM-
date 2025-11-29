const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

const Appointment = require('./models/Appointment');
const Patient = require('./models/Patient');
const Doctor = require('./models/Doctor');

const checkAppointments = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB!\n');

    const appointments = await Appointment.find()
      .populate('patient', 'name')
      .populate('doctor', 'name')
      .sort({ date: 1 });

    console.log(`📊 Total appointments in database: ${appointments.length}\n`);

    appointments.forEach((apt, index) => {
      console.log(`Appointment ${index + 1}:`);
      console.log(`  ID: ${apt._id}`);
      console.log(`  Patient: ${apt.patient?.name || 'N/A'}`);
      console.log(`  Doctor: ${apt.doctor?.name || 'N/A'}`);
      console.log(`  Date (full): ${apt.date}`);
      console.log(`  Date (ISO): ${apt.date.toISOString()}`);
      console.log(`  Date (local date): ${apt.date.toLocaleDateString()}`);
      console.log(`  Date (date only): ${apt.date.toISOString().split('T')[0]}`);
      console.log(`  Time Slot: ${apt.timeSlot}`);
      console.log(`  Status: ${apt.status}`);
      console.log(`  Token: ${apt.tokenNumber}\n`);
    });

    // Test today's filter
    const today = new Date();
    const start = new Date(today);
    start.setHours(0, 0, 0, 0);
    const end = new Date(today);
    end.setHours(23, 59, 59, 999);

    console.log(`\n🔍 Testing today's date filter:`);
    console.log(`  Start: ${start.toISOString()}`);
    console.log(`  End: ${end.toISOString()}\n`);

    const todayAppointments = await Appointment.find({
      date: { $gte: start, $lte: end }
    }).populate('patient', 'name').populate('doctor', 'name');

    console.log(`📅 Appointments for today: ${todayAppointments.length}\n`);

    todayAppointments.forEach((apt, index) => {
      console.log(`  ${index + 1}. ${apt.patient?.name} with ${apt.doctor?.name} at ${apt.timeSlot}`);
    });

    mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

checkAppointments();
