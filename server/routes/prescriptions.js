const express = require('express');
const router = express.Router();
const { verifyToken, authorizeRole } = require('../middleware/auth');
const Prescription = require('../models/Prescription');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const notificationService = require('../services/notificationService');

/**
 * POST /api/prescriptions
 * Create a new prescription (Doctor only)
 */
router.post('/', verifyToken, authorizeRole('doctor'), async (req, res) => {
  try {
    const doctorId = req.user.userId;
    const { patientId, appointmentId, diagnosis, medications, additionalNotes, followUpDate } = req.body;

    // Validate patient exists
    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({ message: 'Patient not found' });
    }

    // Create prescription
    const prescription = new Prescription({
      patient: patientId,
      doctor: doctorId,
      appointment: appointmentId,
      diagnosis,
      medications,
      additionalNotes,
      followUpDate
    });

    await prescription.save();

    // Populate the prescription with patient and doctor details
    await prescription.populate('patient', 'name phone email age gender');
    await prescription.populate('doctor', 'name specialization');

    console.log('✅ Prescription created:', prescription.prescriptionNumber);

    // Send prescription email to patient
    if (patient.email) {
      console.log(`📤 Sending prescription email to ${patient.email}`);
      
      const prescriptionEmailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 700px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%); color: white; padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="margin: 0; font-size: 28px;">🏥 Medical Prescription</h1>
            <p style="margin: 10px 0 0 0; opacity: 0.9;">Smart Queue Management System</p>
          </div>
          
          <div style="background: white; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px;">
            <div style="background: #dbeafe; padding: 15px; border-radius: 8px; margin-bottom: 25px; border-left: 4px solid #2563eb;">
              <p style="margin: 0; font-size: 16px;"><strong>Prescription No:</strong> ${prescription.prescriptionNumber}</p>
              <p style="margin: 5px 0 0 0; font-size: 14px; color: #64748b;">Date: ${new Date(prescription.createdAt).toLocaleDateString()}</p>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 25px;">
              <div style="border: 1px solid #e5e7eb; padding: 15px; border-radius: 8px; background: #f9fafb;">
                <h3 style="margin: 0 0 10px 0; font-size: 14px; color: #6b7280; text-transform: uppercase;">Patient Information</h3>
                <p style="margin: 5px 0;"><strong>Name:</strong> ${prescription.patient.name}</p>
                <p style="margin: 5px 0;"><strong>Age:</strong> ${prescription.patient.age} years</p>
                <p style="margin: 5px 0;"><strong>Gender:</strong> ${prescription.patient.gender}</p>
                <p style="margin: 5px 0;"><strong>Phone:</strong> ${prescription.patient.phone}</p>
              </div>
              
              <div style="border: 1px solid #e5e7eb; padding: 15px; border-radius: 8px; background: #f9fafb;">
                <h3 style="margin: 0 0 10px 0; font-size: 14px; color: #6b7280; text-transform: uppercase;">Doctor Information</h3>
                <p style="margin: 5px 0;"><strong>Dr. ${prescription.doctor.name}</strong></p>
                <p style="margin: 5px 0;">${prescription.doctor.specialization}</p>
              </div>
            </div>

            <div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #f59e0b;">
              <h3 style="margin: 0 0 10px 0; color: #f59e0b;">📋 Diagnosis</h3>
              <p style="margin: 0; font-weight: bold;">${prescription.diagnosis}</p>
            </div>

            <div style="margin-bottom: 25px;">
              <h3 style="color: #2563eb; border-bottom: 2px solid #2563eb; padding-bottom: 10px; margin-bottom: 15px;">💊 Prescribed Medications</h3>
              ${prescription.medications.map((med, index) => `
                <div style="border: 1px solid #e5e7eb; padding: 15px; margin-bottom: 15px; border-radius: 8px; background: #f9fafb;">
                  <div style="font-weight: bold; font-size: 16px; color: #1f2937; margin-bottom: 8px;">${index + 1}. ${med.name}</div>
                  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px;">
                    <span style="font-size: 14px; color: #666;"><strong>Dosage:</strong> ${med.dosage}</span>
                    <span style="font-size: 14px; color: #666;"><strong>Frequency:</strong> ${med.frequency}</span>
                    <span style="font-size: 14px; color: #666;"><strong>Duration:</strong> ${med.duration}</span>
                  </div>
                  ${med.instructions ? `<p style="margin-top: 10px; font-style: italic; color: #666; font-size: 14px;">Instructions: ${med.instructions}</p>` : ''}
                </div>
              `).join('')}
            </div>

            ${prescription.additionalNotes ? `
              <div style="background: #dbeafe; padding: 15px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #2563eb;">
                <h3 style="margin: 0 0 10px 0; color: #2563eb;">📝 Additional Notes</h3>
                <p style="margin: 0;">${prescription.additionalNotes}</p>
              </div>
            ` : ''}

            ${prescription.followUpDate ? `
              <div style="background: #fef3c7; padding: 15px; border-radius: 8px; border-left: 4px solid #f59e0b;">
                <p style="margin: 0;"><strong>📅 Follow-up Date:</strong> ${new Date(prescription.followUpDate).toLocaleDateString()}</p>
              </div>
            ` : ''}

            <div style="margin-top: 40px; padding-top: 20px; border-top: 2px solid #e5e7eb; text-align: right;">
              <div style="margin-top: 50px;">
                <p style="margin: 5px 0; border-top: 1px solid #000; display: inline-block; padding-top: 5px;">_______________________</p>
                <p style="margin: 5px 0;"><strong>Dr. ${prescription.doctor.name}</strong></p>
                <p style="margin: 5px 0;">${prescription.doctor.specialization}</p>
              </div>
            </div>

            <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center; color: #9ca3af; font-size: 12px;">
              <p style="margin: 5px 0;">This is a computer-generated prescription. Signature may be verified electronically.</p>
              <p style="margin: 5px 0;">For any queries, please contact the hospital.</p>
            </div>
          </div>
        </div>
      `;

      try {
        const emailResult = await notificationService.sendEmail(
          patient.email,
          `💊 Your Prescription - ${prescription.prescriptionNumber}`,
          prescriptionEmailHtml,
          { 
            type: 'prescription', 
            prescriptionId: prescription._id, 
            patientId: patient._id,
            doctorId: doctorId 
          }
        );

        if (emailResult && emailResult.success) {
          console.log(`✅ Prescription email sent successfully to ${patient.email}`);
        } else {
          console.error(`❌ Failed to send prescription email to ${patient.email}:`, emailResult?.error);
        }
      } catch (emailError) {
        console.error('⚠️ Error sending prescription email:', emailError);
        // Don't fail the request if email fails
      }
    } else {
      console.log('⚠️ Patient email not available - skipping prescription email');
    }

    res.status(201).json({
      success: true,
      message: 'Prescription created successfully',
      prescription
    });
  } catch (error) {
    console.error('Error creating prescription:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error creating prescription', 
      error: error.message 
    });
  }
});

/**
 * GET /api/prescriptions/doctor
 * Get all prescriptions created by the logged-in doctor
 */
router.get('/doctor', verifyToken, authorizeRole('doctor'), async (req, res) => {
  try {
    const doctorId = req.user.userId;
    const { status, startDate, endDate } = req.query;

    const query = { doctor: doctorId };
    
    if (status) {
      query.status = status;
    }
    
    if (startDate && endDate) {
      query.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const prescriptions = await Prescription.find(query)
      .populate('patient', 'name phone email age gender')
      .populate('doctor', 'name specialization experience contact')
      .populate('appointment', 'tokenNumber date timeSlot')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: prescriptions.length,
      prescriptions
    });
  } catch (error) {
    console.error('Error fetching doctor prescriptions:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching prescriptions', 
      error: error.message 
    });
  }
});

/**
 * GET /api/prescriptions/patient/:patientId
 * Get all prescriptions for a specific patient (Doctor can view)
 */
router.get('/patient/:patientId', verifyToken, async (req, res) => {
  try {
    const { patientId } = req.params;
    const userId = req.user.userId;
    const userRole = req.user.role;

    // Check if user is the patient or a doctor
    if (userRole === 'patient' && userId !== patientId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const prescriptions = await Prescription.find({ patient: patientId })
      .populate('patient', 'name phone email age gender')
      .populate('doctor', 'name specialization contact')
      .populate('appointment', 'tokenNumber date timeSlot')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: prescriptions.length,
      prescriptions
    });
  } catch (error) {
    console.error('Error fetching patient prescriptions:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching prescriptions', 
      error: error.message 
    });
  }
});

/**
 * GET /api/prescriptions/:id
 * Get a specific prescription by ID
 */
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const prescription = await Prescription.findById(req.params.id)
      .populate('patient', 'name phone email age gender place')
      .populate('doctor', 'name specialization experience contact email')
      .populate('appointment', 'tokenNumber date timeSlot status');

    if (!prescription) {
      return res.status(404).json({ message: 'Prescription not found' });
    }

    // Check if user has access
    const userId = req.user.userId;
    const userRole = req.user.role;
    
    if (userRole === 'patient' && prescription.patient._id.toString() !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    if (userRole === 'doctor' && prescription.doctor._id.toString() !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({
      success: true,
      prescription
    });
  } catch (error) {
    console.error('Error fetching prescription:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching prescription', 
      error: error.message 
    });
  }
});

/**
 * PATCH /api/prescriptions/:id
 * Update prescription status (Doctor only)
 */
router.patch('/:id', verifyToken, authorizeRole('doctor'), async (req, res) => {
  try {
    const { status } = req.body;
    const doctorId = req.user.userId;

    const prescription = await Prescription.findById(req.params.id);
    
    if (!prescription) {
      return res.status(404).json({ message: 'Prescription not found' });
    }

    // Check if doctor owns this prescription
    if (prescription.doctor.toString() !== doctorId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    prescription.status = status;
    await prescription.save();

    res.json({
      success: true,
      message: 'Prescription updated successfully',
      prescription
    });
  } catch (error) {
    console.error('Error updating prescription:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating prescription', 
      error: error.message 
    });
  }
});

/**
 * DELETE /api/prescriptions/:id
 * Delete a prescription (Doctor only, within 24 hours of creation)
 */
router.delete('/:id', verifyToken, authorizeRole('doctor'), async (req, res) => {
  try {
    const doctorId = req.user.userId;
    const prescription = await Prescription.findById(req.params.id);

    if (!prescription) {
      return res.status(404).json({ message: 'Prescription not found' });
    }

    // Check if doctor owns this prescription
    if (prescription.doctor.toString() !== doctorId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Check if within 24 hours
    const hoursSinceCreation = (Date.now() - prescription.createdAt) / (1000 * 60 * 60);
    if (hoursSinceCreation > 24) {
      return res.status(403).json({ 
        message: 'Cannot delete prescription after 24 hours' 
      });
    }

    await prescription.deleteOne();

    res.json({
      success: true,
      message: 'Prescription deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting prescription:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error deleting prescription', 
      error: error.message 
    });
  }
});

/**
 * GET /api/prescriptions/admin/all
 * Get all prescriptions (Admin only)
 */
router.get('/admin/all', verifyToken, authorizeRole('admin'), async (req, res) => {
  try {
    console.log('🔍 Admin requesting all prescriptions...');
    
    const prescriptions = await Prescription.find()
      .populate('patient', 'name phone email age gender')
      .populate('doctor', 'name specialization contact')
      .populate('appointment', 'tokenNumber date timeSlot')
      .sort({ createdAt: -1 });

    console.log('📊 Database returned prescriptions count:', prescriptions.length);
    console.log('📋 Database prescriptions:', prescriptions.map(p => ({
      id: p._id,
      prescriptionNumber: p.prescriptionNumber,
      patient: p.patient?.name,
      doctor: p.doctor?.name,
      createdAt: p.createdAt
    })));

    const response = {
      success: true,
      count: prescriptions.length,
      prescriptions
    };

    console.log('📤 Sending response with count:', response.count);
    res.json(response);
  } catch (error) {
    console.error('❌ Error fetching all prescriptions:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching prescriptions', 
      error: error.message 
    });
  }
});

module.exports = router;
