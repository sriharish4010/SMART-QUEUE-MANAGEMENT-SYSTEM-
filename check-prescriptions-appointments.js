// Quick test script to check appointment-prescription relationships
// Run with: node server/check-prescriptions-appointments.js

const mongoose = require('mongoose');
require('dotenv').config({ path: './server/.env' });

const Appointment = require('./server/models/Appointment');
const Prescription = require('./server/models/Prescription');
const Patient = require('./server/models/Patient');

async function checkPrescriptionAppointmentLinks() {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/smart-queue-management');
    console.log('✅ Connected to MongoDB\n');

    // Get all appointments
    const appointments = await Appointment.find()
      .populate('patient', 'name email')
      .populate('doctor', 'name')
      .sort({ date: -1 });

    console.log(`📋 Total Appointments: ${appointments.length}\n`);

    // Check each appointment for linked prescription
    console.log('🔍 Checking Appointment-Prescription Links:\n');
    console.log('='.repeat(80));

    for (const apt of appointments) {
      const prescription = await Prescription.findOne({ appointment: apt._id });
      
      const status = prescription ? '✅ HAS PRESCRIPTION' : '❌ NO PRESCRIPTION';
      const emailStatus = apt.patient?.email ? `📧 ${apt.patient.email}` : '⚠️ NO EMAIL';
      
      console.log(`\nToken #${apt.tokenNumber} | Status: ${apt.status}`);
      console.log(`  Patient: ${apt.patient?.name || 'Unknown'}`);
      console.log(`  Email: ${emailStatus}`);
      console.log(`  Doctor: Dr. ${apt.doctor?.name || 'Unknown'}`);
      console.log(`  Date: ${new Date(apt.date).toLocaleDateString()}`);
      console.log(`  Prescription: ${status}`);
      
      if (prescription) {
        console.log(`    → Prescription #: ${prescription.prescriptionNumber}`);
        console.log(`    → Diagnosis: ${prescription.diagnosis}`);
        console.log(`    → Medications: ${prescription.medications.length}`);
      }
    }

    console.log('\n' + '='.repeat(80));

    // Summary statistics
    const totalWithPrescriptions = await Prescription.countDocuments();
    const appointmentsWithPrescriptions = appointments.filter(async apt => {
      return await Prescription.findOne({ appointment: apt._id });
    }).length;

    console.log('\n📊 SUMMARY:');
    console.log(`  Total Appointments: ${appointments.length}`);
    console.log(`  Total Prescriptions: ${totalWithPrescriptions}`);
    console.log(`  Completed Appointments: ${appointments.filter(a => a.status === 'completed').length}`);
    console.log(`  In-Progress Appointments: ${appointments.filter(a => a.status === 'in-progress').length}`);
    console.log(`  Waiting Appointments: ${appointments.filter(a => a.status === 'waiting').length}`);
    console.log(`  Scheduled Appointments: ${appointments.filter(a => a.status === 'scheduled').length}`);

    // Find prescriptions without appointments
    const prescriptionsWithoutAppointments = await Prescription.find({ appointment: { $exists: false } });
    if (prescriptionsWithoutAppointments.length > 0) {
      console.log(`\n⚠️ WARNING: ${prescriptionsWithoutAppointments.length} prescriptions NOT linked to any appointment!`);
      prescriptionsWithoutAppointments.forEach(p => {
        console.log(`  - ${p.prescriptionNumber} (Patient: ${p.patient})`);
      });
    }

    // Check for patients without email
    const patientsWithoutEmail = await Patient.find({ $or: [{ email: { $exists: false } }, { email: '' }] });
    if (patientsWithoutEmail.length > 0) {
      console.log(`\n⚠️ WARNING: ${patientsWithoutEmail.length} patients have NO email address!`);
      patientsWithoutEmail.forEach(p => {
        console.log(`  - ${p.name} (Phone: ${p.phone})`);
      });
    }

    console.log('\n✅ Check complete!\n');
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

checkPrescriptionAppointmentLinks();
