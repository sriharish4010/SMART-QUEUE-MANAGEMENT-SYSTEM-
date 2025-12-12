const mongoose = require('mongoose');
const Appointment = require('./models/Appointment');
const Patient = require('./models/Patient');
const Doctor = require('./models/Doctor');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/smartqueue')
  .then(() => {
    console.log('✅ Connected to MongoDB');
    addMoreAppointments();
  })
  .catch(err => {
    console.error('❌ Database connection error:', err);
    process.exit(1);
  });

async function addMoreAppointments() {
  try {
    // Get all doctors and patients
    const doctors = await Doctor.find({});
    const patients = await Patient.find({});
    
    console.log(`Found ${doctors.length} doctors and ${patients.length} patients`);
    
    if (doctors.length === 0 || patients.length === 0) {
      console.log('❌ Need doctors and patients in database first');
      process.exit(1);
    }

    // Clear existing appointments first
    await Appointment.deleteMany({});
    console.log('🗑️ Cleared existing appointments');

    // Generate appointments for today and next few days
    const today = new Date();
    const appointments = [];

    // Create appointments for the next 7 days
    for (let day = 0; day < 7; day++) {
      const appointmentDate = new Date(today);
      appointmentDate.setDate(today.getDate() + day);
      
      // Skip Sundays for most doctors
      if (appointmentDate.getDay() === 0) continue;

      // Create 5-10 appointments per day
      const appointmentsPerDay = Math.floor(Math.random() * 6) + 5;
      
      for (let i = 0; i < appointmentsPerDay; i++) {
        const randomDoctor = doctors[Math.floor(Math.random() * doctors.length)];
        const randomPatient = patients[Math.floor(Math.random() * patients.length)];
        
        // Generate random time within doctor's availability
        const startHour = parseInt(randomDoctor.availabilityStart.split(':')[0]);
        const endHour = parseInt(randomDoctor.availabilityEnd.split(':')[0]);
        const randomHour = Math.floor(Math.random() * (endHour - startHour)) + startHour;
        const randomMinute = Math.floor(Math.random() * 4) * 15; // 0, 15, 30, 45
        
        const appointmentDateTime = new Date(appointmentDate);
        appointmentDateTime.setHours(randomHour, randomMinute, 0, 0);
        
        // Random status distribution
        const statuses = ['scheduled', 'waiting', 'in-progress', 'completed', 'cancelled'];
        const statusWeights = [0.4, 0.2, 0.2, 0.15, 0.05]; // More scheduled appointments
        let randomValue = Math.random();
        let selectedStatus = 'scheduled';
        
        for (let j = 0; j < statuses.length; j++) {
          if (randomValue < statusWeights[j]) {
            selectedStatus = statuses[j];
            break;
          }
          randomValue -= statusWeights[j];
        }
        
        // Generate unique token number for each appointment
        const tokenNumber = `T${day.toString().padStart(2, '0')}${i.toString().padStart(3, '0')}`;
        
        // Create appointment with required fields
        const appointment = {
          patient: randomPatient._id,
          doctor: randomDoctor._id,
          tokenNumber: tokenNumber,
          date: appointmentDateTime,
          timeSlot: `${randomHour.toString().padStart(2, '0')}:${randomMinute.toString().padStart(2, '0')}`,
          status: selectedStatus,
          queuePosition: i + 1,
          estimatedWaitTime: Math.floor(Math.random() * 30) + 10, // 10-40 minutes
          description: [
            'Regular checkup',
            'Follow-up visit',
            'Consultation',
            'Health screening',
            'Medical examination'
          ][Math.floor(Math.random() * 5)]
        };
        
        appointments.push(appointment);
      }
    }

    // Insert all appointments
    const insertedAppointments = await Appointment.insertMany(appointments);
    
    console.log(`✅ Successfully added ${insertedAppointments.length} appointments to the database`);
    
    // Show some statistics
    const today_start = new Date(today);
    today_start.setHours(0, 0, 0, 0);
    const today_end = new Date(today);
    today_end.setHours(23, 59, 59, 999);
    
    const todayAppointments = await Appointment.find({
      date: { $gte: today_start, $lte: today_end }
    });
    
    console.log(`📊 Today's appointments: ${todayAppointments.length}`);
    
    // Show appointments by status
    const statusCounts = await Appointment.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);
    
    console.log('\n📊 Appointments by status:');
    statusCounts.forEach(stat => {
      console.log(`   ${stat._id}: ${stat.count}`);
    });

    console.log('\n🎉 Database updated with realistic appointment data!');
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Error adding appointments:', error);
    process.exit(1);
  }
}