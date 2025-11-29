const mongoose = require('mongoose');
const Appointment = require('./models/Appointment');

mongoose.connect('mongodb://localhost:27017/smart-queue-management')
  .then(async () => {
    console.log('✅ Connected to MongoDB');
    
    // Get today's date
    const today = new Date();
    today.setHours(10, 0, 0, 0); // Set to 10:00 AM
    
    console.log('\n📅 Updating appointment to today:', today.toISOString().split('T')[0]);
    
    // Update the appointment to today
    const result = await Appointment.updateOne(
      { tokenNumber: 'T001' },
      { $set: { date: today } }
    );
    
    console.log('✅ Updated:', result.modifiedCount, 'appointment(s)');
    
    // Verify
    const apt = await Appointment.findOne({ tokenNumber: 'T001' }).select('date tokenNumber patient doctor');
    console.log('\n📋 Updated appointment:');
    console.log('Token:', apt.tokenNumber);
    console.log('Date:', apt.date.toISOString().split('T')[0]);
    console.log('Today:', new Date().toISOString().split('T')[0]);
    console.log('Match:', apt.date.toISOString().split('T')[0] === new Date().toISOString().split('T')[0] ? '✅ YES' : '❌ NO');
    
    process.exit(0);
  })
  .catch(err => {
    console.error('❌ Error:', err.message);
    process.exit(1);
  });
