require('dotenv').config();
const mongoose = require('mongoose');

const Admin = require('./models/Admin');
const Patient = require('./models/Patient');
const Doctor = require('./models/Doctor');
const Appointment = require('./models/Appointment');
const Prescription = require('./models/Prescription');
const Message = require('./models/Message');

async function retrieveData() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('\n✅ Connected to MongoDB\n');

    // Get collection counts
    const adminCount = await Admin.countDocuments();
    const patientCount = await Patient.countDocuments();
    const doctorCount = await Doctor.countDocuments();
    const appointmentCount = await Appointment.countDocuments();
    const prescriptionCount = await Prescription.countDocuments();
    const messageCount = await Message.countDocuments();

    console.log('📊 DATABASE SUMMARY:\n');
    console.log(`👨‍💼 Admins: ${adminCount}`);
    console.log(`👥 Patients: ${patientCount}`);
    console.log(`👨‍⚕️ Doctors: ${doctorCount}`);
    console.log(`📅 Appointments: ${appointmentCount}`);
    console.log(`💊 Prescriptions: ${prescriptionCount}`);
    console.log(`💬 Messages: ${messageCount}`);

    // Retrieve all data
    console.log('\n' + '='.repeat(80) + '\n');

    if (adminCount > 0) {
      console.log('👨‍💼 ADMINS:\n');
      const admins = await Admin.find().select('-password');
      admins.forEach((admin, i) => {
        console.log(`${i + 1}. ${admin.name}`);
        console.log(`   Email: ${admin.email}`);
        console.log(`   Phone: ${admin.phone}`);
        console.log(`   Role: ${admin.role}`);
        console.log();
      });
    }

    if (patientCount > 0) {
      console.log('\n' + '='.repeat(80) + '\n');
      console.log('👥 PATIENTS:\n');
      const patients = await Patient.find().select('-password');
      patients.forEach((patient, i) => {
        console.log(`${i + 1}. ${patient.name}`);
        console.log(`   Email: ${patient.email}`);
        console.log(`   Phone: ${patient.phone}`);
        console.log(`   Age: ${patient.age}, Gender: ${patient.gender}`);
        console.log(`   Blood Group: ${patient.bloodGroup}`);
        console.log(`   Address: ${patient.address}`);
        console.log();
      });
    }

    if (doctorCount > 0) {
      console.log('\n' + '='.repeat(80) + '\n');
      console.log('👨‍⚕️ DOCTORS:\n');
      const doctors = await Doctor.find().select('-password');
      doctors.forEach((doctor, i) => {
        console.log(`${i + 1}. Dr. ${doctor.name}`);
        console.log(`   Email: ${doctor.email}`);
        console.log(`   Phone: ${doctor.phone}`);
        console.log(`   Specialization: ${doctor.specialization}`);
        console.log(`   Qualification: ${doctor.qualification}`);
        console.log(`   Experience: ${doctor.experience} years`);
        console.log(`   Consultation Fee: ₹${doctor.consultationFee || 'N/A'}`);
        console.log(`   Available Days: ${doctor.availableDays?.join(', ') || 'N/A'}`);
        if (doctor.availableTime) {
          console.log(`   Available Time: ${doctor.availableTime.start} - ${doctor.availableTime.end}`);
        }
        console.log();
      });
    }

    if (appointmentCount > 0) {
      console.log('\n' + '='.repeat(80) + '\n');
      console.log('📅 APPOINTMENTS:\n');
      const appointments = await Appointment.find()
        .populate('patient', 'name phone')
        .populate('doctor', 'name specialization')
        .sort({ appointmentDate: -1 });
      
      appointments.forEach((apt, i) => {
        console.log(`${i + 1}. Token: ${apt.tokenNumber}`);
        console.log(`   Patient: ${apt.patient?.name || 'N/A'} (${apt.patient?.phone || 'N/A'})`);
        console.log(`   Doctor: Dr. ${apt.doctor?.name || 'N/A'} - ${apt.doctor?.specialization || 'N/A'}`);
        console.log(`   Date: ${new Date(apt.appointmentDate).toLocaleDateString()}`);
        console.log(`   Time: ${apt.appointmentTime}`);
        console.log(`   Status: ${apt.status}`);
        if (apt.skippedReason) {
          console.log(`   Skip Reason: ${apt.skippedReason}`);
        }
        if (apt.symptoms) {
          console.log(`   Symptoms: ${apt.symptoms}`);
        }
        console.log();
      });
    }

    if (prescriptionCount > 0) {
      console.log('\n' + '='.repeat(80) + '\n');
      console.log('💊 PRESCRIPTIONS:\n');
      const prescriptions = await Prescription.find()
        .populate('patient', 'name')
        .populate('doctor', 'name')
        .populate('appointment', 'tokenNumber')
        .sort({ createdAt: -1 });
      
      prescriptions.forEach((rx, i) => {
        console.log(`${i + 1}. Token: ${rx.appointment?.tokenNumber || 'N/A'}`);
        console.log(`   Patient: ${rx.patient?.name || 'N/A'}`);
        console.log(`   Doctor: Dr. ${rx.doctor?.name || 'N/A'}`);
        console.log(`   Diagnosis: ${rx.diagnosis}`);
        console.log(`   Medications:`);
        rx.medications.forEach((med, j) => {
          console.log(`      ${j + 1}. ${med.name} - ${med.dosage}`);
          console.log(`         ${med.frequency}, ${med.duration}`);
          if (med.instructions) {
            console.log(`         Instructions: ${med.instructions}`);
          }
        });
        if (rx.notes) {
          console.log(`   Notes: ${rx.notes}`);
        }
        console.log();
      });
    }

    if (messageCount > 0) {
      console.log('\n' + '='.repeat(80) + '\n');
      console.log('💬 MESSAGES:\n');
      const messages = await Message.find().sort({ createdAt: -1 }).limit(20);
      messages.forEach((msg, i) => {
        console.log(`${i + 1}. [${msg.type.toUpperCase()}] To: ${msg.to}`);
        console.log(`   Subject: ${msg.subject || 'N/A'}`);
        console.log(`   Status: ${msg.status}`);
        console.log(`   Sent: ${new Date(msg.createdAt).toLocaleString()}`);
        if (msg.error) {
          console.log(`   Error: ${msg.error}`);
        }
        console.log();
      });
    }

    console.log('\n' + '='.repeat(80) + '\n');
    console.log('✅ Data retrieval complete!\n');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

retrieveData();
