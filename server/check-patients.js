const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

const Patient = require('./models/Patient');

const uri = process.env.MONGO_URI;

mongoose.connect(uri)
  .then(async () => {
    console.log("✅ Connected to MongoDB");
    
    const patients = await Patient.find();
    console.log(`\n📊 Total patients: ${patients.length}\n`);
    
    if (patients.length > 0) {
      patients.forEach((patient, index) => {
        console.log(`${index + 1}. ${patient.name}`);
        console.log(`   Phone: ${patient.phone}`);
        console.log(`   Email: ${patient.email}`);
        console.log(`   Age: ${patient.age}, Gender: ${patient.gender}`);
        console.log('');
      });
    } else {
      console.log('⚠️ No patients found in database');
    }
    
    process.exit(0);
  })
  .catch((err) => {
    console.error("❌ Error:", err.message);
    process.exit(1);
  });
