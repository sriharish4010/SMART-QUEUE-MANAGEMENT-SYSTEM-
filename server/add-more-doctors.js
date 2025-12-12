const mongoose = require('mongoose');
const Doctor = require('./models/Doctor');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/smartqueue')
  .then(() => {
    console.log('✅ Connected to MongoDB');
    addMoreDoctors();
  })
  .catch(err => {
    console.error('❌ Database connection error:', err);
    process.exit(1);
  });

async function addMoreDoctors() {
  try {
    // Clear existing doctors first
    await Doctor.deleteMany({});
    console.log('🗑️ Cleared existing doctors');

    // Add comprehensive list of doctors with proper schedules
    const doctors = [
      {
        name: "Dr. Amit Sharma",
        email: "amit.sharma@smartqueue.com",
        contact: "+91-9876543210",
        specialization: "Cardiologist",
        experience: 15,
        password: "doctor123",
        availableDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        availabilityStart: "09:00",
        availabilityEnd: "17:00",
        slotDuration: 20,
        status: "available"
      },
      {
        name: "Dr. Priya Patel",
        email: "priya.patel@smartqueue.com",
        contact: "+91-9876543211",
        specialization: "Pediatrician",
        experience: 12,
        password: "doctor123",
        availableDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        availabilityStart: "08:00",
        availabilityEnd: "16:00",
        slotDuration: 15,
        status: "available"
      },
      {
        name: "Dr. Rajesh Kumar",
        email: "rajesh.kumar@smartqueue.com",
        contact: "+91-9876543212",
        specialization: "Orthopedic",
        experience: 18,
        password: "doctor123",
        availableDays: ["Monday", "Tuesday", "Thursday", "Friday", "Saturday", "Sunday"],
        availabilityStart: "10:00",
        availabilityEnd: "18:00",
        slotDuration: 30,
        status: "available"
      },
      {
        name: "Dr. Sneha Reddy",
        email: "sneha.reddy@smartqueue.com",
        contact: "+91-9876543213",
        specialization: "Gynecologist",
        experience: 10,
        password: "doctor123",
        availableDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        availabilityStart: "09:30",
        availabilityEnd: "17:30",
        slotDuration: 20,
        status: "available"
      },
      {
        name: "Dr. Vikram Singh",
        email: "vikram.singh@smartqueue.com",
        contact: "+91-9876543214",
        specialization: "Neurologist",
        experience: 20,
        password: "doctor123",
        availableDays: ["Monday", "Tuesday", "Wednesday", "Friday", "Saturday"],
        availabilityStart: "08:30",
        availabilityEnd: "16:30",
        slotDuration: 25,
        status: "available"
      },
      {
        name: "Dr. Arun Menon",
        email: "arun.menon@smartqueue.com",
        contact: "+91-9876543215",
        specialization: "Dermatologist",
        experience: 8,
        password: "doctor123",
        availableDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Sunday"],
        availabilityStart: "11:00",
        availabilityEnd: "19:00",
        slotDuration: 15,
        status: "available"
      },
      {
        name: "Dr. Kavitha Nair",
        email: "kavitha.nair@smartqueue.com",
        contact: "+91-9876543216",
        specialization: "General Medicine",
        experience: 14,
        password: "doctor123",
        availableDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        availabilityStart: "07:00",
        availabilityEnd: "15:00",
        slotDuration: 10,
        status: "available"
      },
      {
        name: "Dr. Suresh Gupta",
        email: "suresh.gupta@smartqueue.com",
        contact: "+91-9876543217",
        specialization: "ENT Specialist",
        experience: 16,
        password: "doctor123",
        availableDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Saturday", "Sunday"],
        availabilityStart: "10:30",
        availabilityEnd: "18:30",
        slotDuration: 20,
        status: "available"
      }
    ];

    // Insert all doctors
    const insertedDoctors = await Doctor.insertMany(doctors);
    
    console.log(`✅ Successfully added ${insertedDoctors.length} doctors to the database:`);
    insertedDoctors.forEach((doc, i) => {
      console.log(`${i+1}. Dr. ${doc.name} - ${doc.specialization} (₹${doc.consultationFee})`);
    });

    console.log('\n🎉 Database updated with realistic doctor data!');
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Error adding doctors:', error);
    process.exit(1);
  }
}