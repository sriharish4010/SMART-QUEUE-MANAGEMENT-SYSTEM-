const mongoose = require('mongoose');
const Doctor = require('./models/Doctor');

mongoose.connect('mongodb://localhost:27017/smart-queue-management')
  .then(async () => {
    console.log('✅ Connected to MongoDB');
    
    const doctors = await Doctor.find().select('name email specialization experience');
    
    console.log(`\n📋 Total doctors in database: ${doctors.length}\n`);
    
    if (doctors.length === 0) {
      console.log('⚠️ No doctors found in database!');
    } else {
      doctors.forEach((doctor, index) => {
        console.log(`${index + 1}. Name: ${doctor.name}`);
        console.log(`   Email: ${doctor.email}`);
        console.log(`   Specialization: ${doctor.specialization}`);
        console.log(`   Experience: ${doctor.experience}`);
        console.log('');
      });
    }
    
    process.exit(0);
  })
  .catch(err => {
    console.error('❌ Error:', err.message);
    process.exit(1);
  });
