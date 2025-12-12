const mongoose = require('mongoose');
const Patient = require('./models/Patient');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/smartqueue')
  .then(() => {
    console.log('✅ Connected to MongoDB');
    addMorePatients();
  })
  .catch(err => {
    console.error('❌ Database connection error:', err);
    process.exit(1);
  });

async function addMorePatients() {
  try {
    // Clear existing patients first
    await Patient.deleteMany({});
    console.log('🗑️ Cleared existing patients');

    // Add comprehensive list of patients
    const patients = [
      {
        name: "Rajesh Kumar",
        email: "rajesh.kumar@email.com",
        phone: "+91-9876543301",
        place: "MG Road, Bangalore",
        age: 45,
        gender: "male",
        password: "patient123",
        aadhaarNumber: "123456789012"
      },
      {
        name: "Priya Sharma",
        email: "priya.sharma@email.com",
        phone: "+91-9876543303",
        place: "Brigade Road, Bangalore",
        age: 32,
        gender: "female",
        password: "patient123",
        aadhaarNumber: "123456789013"
      },
      {
        name: "Amit Patel",
        email: "amit.patel@email.com",
        phone: "+91-9876543305",
        place: "Koramangala, Bangalore",
        age: 28,
        gender: "male",
        password: "patient123",
        aadhaarNumber: "123456789014"
      },
      {
        name: "Sneha Reddy",
        email: "sneha.reddy@email.com",
        phone: "+91-9876543307",
        place: "Indiranagar, Bangalore",
        age: 29,
        gender: "female",
        password: "patient123",
        aadhaarNumber: "123456789015"
      },
      {
        name: "Vikram Singh",
        email: "vikram.singh@email.com",
        phone: "+91-9876543309",
        place: "Whitefield, Bangalore",
        age: 38,
        gender: "male",
        password: "patient123",
        aadhaarNumber: "123456789016"
      },
      {
        name: "Kavitha Nair",
        email: "kavitha.nair@email.com",
        phone: "+91-9876543311",
        place: "HSR Layout, Bangalore",
        age: 34,
        gender: "female",
        password: "patient123",
        aadhaarNumber: "123456789017"
      },
      {
        name: "Suresh Gupta",
        email: "suresh.gupta@email.com",
        phone: "+91-9876543313",
        place: "Electronic City, Bangalore",
        age: 52,
        gender: "male",
        password: "patient123",
        aadhaarNumber: "123456789018"
      },
      {
        name: "Meera Krishnan",
        email: "meera.krishnan@email.com",
        phone: "+91-9876543315",
        place: "Jayanagar, Bangalore",
        age: 41,
        gender: "female",
        password: "patient123",
        aadhaarNumber: "123456789019"
      },
      {
        name: "Arjun Menon",
        email: "arjun.menon@email.com",
        phone: "+91-9876543317",
        place: "Malleshwaram, Bangalore",
        age: 26,
        gender: "male",
        password: "patient123",
        aadhaarNumber: "123456789020"
      },
      {
        name: "Deepika Joshi",
        email: "deepika.joshi@email.com",
        phone: "+91-9876543319",
        place: "BTM Layout, Bangalore",
        age: 35,
        gender: "female",
        password: "patient123",
        aadhaarNumber: "123456789021"
      },
      {
        name: "Karthik Raman",
        email: "karthik.raman@email.com",
        phone: "+91-9876543321",
        place: "Sarjapur Road, Bangalore",
        age: 31,
        gender: "male",
        password: "patient123",
        aadhaarNumber: "123456789022"
      },
      {
        name: "Anitha Sundaram",
        email: "anitha.sundaram@email.com",
        phone: "+91-9876543323",
        place: "RT Nagar, Bangalore",
        age: 48,
        gender: "female",
        password: "patient123",
        aadhaarNumber: "123456789023"
      }
    ];

    // Insert all patients
    const insertedPatients = await Patient.insertMany(patients);
    
    console.log(`✅ Successfully added ${insertedPatients.length} patients to the database:`);
    insertedPatients.forEach((patient, i) => {
      console.log(`${i+1}. ${patient.name} - ${patient.age} years, ${patient.gender} (${patient.place})`);
    });

    console.log('\n🎉 Database updated with realistic patient data!');
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Error adding patients:', error);
    process.exit(1);
  }
}