const mongoose = require('mongoose');
require('dotenv').config();

const Appointment = require('./models/Appointment');

async function fixDuplicateTokens() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Find all appointments grouped by doctor and date
    const appointments = await Appointment.find().sort({ doctor: 1, date: 1, createdAt: 1 });
    
    console.log(`Found ${appointments.length} appointments`);

    // Group by doctor and date
    const groups = {};
    appointments.forEach(apt => {
      const key = `${apt.doctor}_${apt.date.toISOString().split('T')[0]}`;
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(apt);
    });

    console.log(`Found ${Object.keys(groups).length} groups (doctor + date combinations)`);

    // Fix token numbers for each group
    let updatedCount = 0;
    for (const key in groups) {
      const groupAppointments = groups[key];
      
      // Re-assign token numbers sequentially
      for (let i = 0; i < groupAppointments.length; i++) {
        const apt = groupAppointments[i];
        const newTokenNumber = `T${String(i + 1).padStart(3, '0')}`;
        
        if (apt.tokenNumber !== newTokenNumber) {
          apt.tokenNumber = newTokenNumber;
          apt.queuePosition = i + 1;
          await apt.save();
          updatedCount++;
          console.log(`Updated appointment ${apt._id}: ${apt.tokenNumber} -> ${newTokenNumber}`);
        }
      }
    }

    console.log(`✅ Fixed ${updatedCount} appointments with duplicate/incorrect tokens`);
    console.log('Done!');
    
    process.exit(0);
  } catch (error) {
    console.error('Error fixing tokens:', error);
    process.exit(1);
  }
}

fixDuplicateTokens();
