const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const notificationService = require('../services/notificationService');
const appointmentReminderJob = require('../jobs/appointmentReminderJob');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');

/**
 * Test Notifications Endpoint
 * This file provides test endpoints to manually trigger and verify notification functionality
 */

// Health check endpoint (no auth required)
router.get('/health-check', (req, res) => {
  res.json({ 
    success: true, 
    status: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// Public test endpoints for standalone HTML tester (no auth required)
router.post('/send-sms', async (req, res) => {
  try {
    const { phone, message } = req.body;
    
    if (!phone) {
      return res.status(400).json({ 
        success: false,
        message: 'Phone number is required' 
      });
    }

    if (!message) {
      return res.status(400).json({ 
        success: false,
        message: 'Message is required' 
      });
    }

    console.log('📱 Testing SMS to:', phone);
    
    const result = await notificationService.sendSMS(phone, message);
    
    res.json({
      success: true,
      message: 'SMS sent successfully',
      messageId: result.messageId || result.sid,
      demo: result.demo || false,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('❌ Error sending test SMS:', error);
    res.status(500).json({ 
      success: false,
      message: error.message || 'Error sending SMS'
    });
  }
});

router.post('/send-email', async (req, res) => {
  try {
    const { to, subject, html } = req.body;
    
    if (!to) {
      return res.status(400).json({ 
        success: false,
        message: 'Email address is required' 
      });
    }

    if (!subject) {
      return res.status(400).json({ 
        success: false,
        message: 'Subject is required' 
      });
    }

    if (!html) {
      return res.status(400).json({ 
        success: false,
        message: 'Email content is required' 
      });
    }

    console.log('📧 Testing email to:', to);
    
    const result = await notificationService.sendEmail(to, subject, html);
    
    res.json({
      success: true,
      message: 'Email sent successfully',
      messageId: result.messageId,
      demo: result.demo || false,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('❌ Error sending test email:', error);
    res.status(500).json({ 
      success: false,
      message: error.message || 'Error sending email'
    });
  }
});

// Test SMS sending (authenticated)
router.post('/test-sms', verifyToken, async (req, res) => {
  try {
    const { phoneNumber, message } = req.body;
    
    if (!phoneNumber) {
      return res.status(400).json({ message: 'Phone number is required' });
    }

    const testMessage = message || '🧪 Test SMS from Smart Queue Management System. If you received this, SMS notifications are working! ✅';
    
    const result = await notificationService.sendSMS(phoneNumber, testMessage);
    
    res.json({
      success: true,
      message: 'Test SMS sent successfully',
      result,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error sending test SMS:', error);
    res.status(500).json({ 
      message: 'Error sending test SMS', 
      error: error.message 
    });
  }
});

// Test Email sending
router.post('/test-email', verifyToken, async (req, res) => {
  try {
    const { email, subject, htmlContent } = req.body;
    
    if (!email) {
      return res.status(400).json({ message: 'Email address is required' });
    }

    const testSubject = subject || '🧪 Test Email - Smart Queue Management';
    const testHtml = htmlContent || `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #3B82F6 0%, #2563EB 100%); padding: 30px; border-radius: 10px; text-align: center;">
          <h1 style="color: white; margin: 0;">🧪 Test Email</h1>
        </div>
        
        <div style="background: white; padding: 30px; border: 1px solid #E5E7EB; border-radius: 0 0 10px 10px; margin-top: 20px;">
          <p style="font-size: 18px; color: #1F2937;">
            <strong>✅ Email Notifications are Working!</strong>
          </p>
          
          <p style="color: #6B7280; font-size: 16px;">
            If you received this email, your Smart Queue Management System email notifications are configured correctly.
          </p>
          
          <div style="background: #EFF6FF; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <p style="margin: 0; color: #1E40AF; font-size: 14px;">
              <strong>Test Time:</strong> ${new Date().toLocaleString()}
            </p>
          </div>
          
          <p style="color: #9CA3AF; font-size: 12px; margin-top: 30px;">
            This is a test message from Smart Queue Management System.
          </p>
        </div>
      </div>
    `;
    
    const result = await notificationService.sendEmail(email, testSubject, testHtml);
    
    res.json({
      success: true,
      message: 'Test email sent successfully',
      result,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error sending test email:', error);
    res.status(500).json({ 
      message: 'Error sending test email', 
      error: error.message 
    });
  }
});

// Test Appointment Reminder
router.post('/test-appointment-reminder/:appointmentId', verifyToken, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.appointmentId)
      .populate('doctor')
      .populate('patient');

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    console.log('📧 Testing appointment reminder for:', {
      patient: appointment.patient.name,
      doctor: appointment.doctor.name,
      date: appointment.date,
      time: appointment.timeSlot,
      token: appointment.tokenNumber
    });

    const result = await notificationService.sendAppointmentReminder(appointment);

    res.json({
      success: true,
      message: 'Appointment reminder sent successfully',
      appointment: {
        patient: appointment.patient.name,
        patientPhone: appointment.patient.phone,
        patientEmail: appointment.patient.email,
        doctor: appointment.doctor.name,
        tokenNumber: appointment.tokenNumber,
        date: appointment.date,
        timeSlot: appointment.timeSlot
      },
      result,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error sending appointment reminder:', error);
    res.status(500).json({ 
      message: 'Error sending appointment reminder', 
      error: error.message 
    });
  }
});

// Test Doctor Arrival Notification
router.post('/test-doctor-arrival/:appointmentId', verifyToken, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.appointmentId)
      .populate('doctor')
      .populate('patient');

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    console.log('🚗 Testing doctor arrival notification for:', {
      patient: appointment.patient.name,
      doctor: appointment.doctor.name,
      token: appointment.tokenNumber
    });

    // Send email notification
    const result = await notificationService.notifyDoctorOfPatientArrival(
      appointment.doctor,
      appointment.patient,
      appointment
    );

    // Emit Socket.IO event
    const io = req.app.get('io');
    if (io) {
      io.to(`doctor-${appointment.doctor._id}`).emit('patient-arrived', {
        patientId: appointment.patient._id,
        patientName: appointment.patient.name,
        appointmentId: appointment._id,
        tokenNumber: appointment.tokenNumber,
        distance: '< 500m'
      });
      console.log(`✅ Socket.IO event emitted to doctor-${appointment.doctor._id}`);
    }

    res.json({
      success: true,
      message: 'Doctor arrival notification sent successfully',
      appointment: {
        patient: appointment.patient.name,
        doctor: appointment.doctor.name,
        doctorEmail: appointment.doctor.email,
        tokenNumber: appointment.tokenNumber
      },
      result,
      socketEmitted: !!io,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error sending doctor arrival notification:', error);
    res.status(500).json({ 
      message: 'Error sending doctor arrival notification', 
      error: error.message 
    });
  }
});

// Test Queue Alert
router.post('/test-queue-alert/:appointmentId', verifyToken, async (req, res) => {
  try {
    const { position } = req.body;
    
    if (!position) {
      return res.status(400).json({ message: 'Queue position is required' });
    }

    const appointment = await Appointment.findById(req.params.appointmentId)
      .populate('doctor')
      .populate('patient');

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    console.log('📍 Testing queue alert for:', {
      patient: appointment.patient.name,
      position,
      token: appointment.tokenNumber
    });

    const result = await notificationService.sendQueueAlert(appointment, position);

    // Emit Socket.IO event
    const io = req.app.get('io');
    if (io) {
      io.to(`patient-${appointment.patient._id}`).emit('queue-update', {
        appointmentId: appointment._id,
        position,
        tokenNumber: appointment.tokenNumber
      });
      console.log(`✅ Socket.IO event emitted to patient-${appointment.patient._id}`);
    }

    res.json({
      success: true,
      message: 'Queue alert sent successfully',
      appointment: {
        patient: appointment.patient.name,
        patientPhone: appointment.patient.phone,
        position,
        tokenNumber: appointment.tokenNumber
      },
      result,
      socketEmitted: !!io,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error sending queue alert:', error);
    res.status(500).json({ 
      message: 'Error sending queue alert', 
      error: error.message 
    });
  }
});

// Test "Your Turn" Notification
router.post('/test-your-turn/:appointmentId', verifyToken, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.appointmentId)
      .populate('doctor')
      .populate('patient');

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    console.log('🎉 Testing your turn notification for:', {
      patient: appointment.patient.name,
      doctor: appointment.doctor.name,
      token: appointment.tokenNumber
    });

    const result = await notificationService.sendYourTurnNotification(appointment);

    // Emit Socket.IO event
    const io = req.app.get('io');
    if (io) {
      io.to(`patient-${appointment.patient._id}`).emit('your-turn', {
        appointmentId: appointment._id,
        tokenNumber: appointment.tokenNumber,
        doctorName: appointment.doctor.name
      });
      console.log(`✅ Socket.IO event emitted to patient-${appointment.patient._id}`);
    }

    res.json({
      success: true,
      message: 'Your turn notification sent successfully',
      appointment: {
        patient: appointment.patient.name,
        patientPhone: appointment.patient.phone,
        patientEmail: appointment.patient.email,
        doctor: appointment.doctor.name,
        tokenNumber: appointment.tokenNumber
      },
      result,
      socketEmitted: !!io,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error sending your turn notification:', error);
    res.status(500).json({ 
      message: 'Error sending your turn notification', 
      error: error.message 
    });
  }
});

// Get all appointments (for testing)
router.get('/appointments', verifyToken, async (req, res) => {
  try {
    const appointments = await Appointment.find()
      .populate('doctor', 'name email specialization')
      .populate('patient', 'name email phone')
      .sort({ date: -1 })
      .limit(20);

    res.json({
      success: true,
      count: appointments.length,
      appointments: appointments.map(apt => ({
        _id: apt._id,
        tokenNumber: apt.tokenNumber,
        patientName: apt.patient?.name,
        patientPhone: apt.patient?.phone,
        patientEmail: apt.patient?.email,
        doctorName: apt.doctor?.name,
        doctorEmail: apt.doctor?.email,
        date: apt.date,
        timeSlot: apt.timeSlot,
        status: apt.status
      }))
    });
  } catch (error) {
    console.error('Error fetching appointments:', error);
    res.status(500).json({ 
      message: 'Error fetching appointments', 
      error: error.message 
    });
  }
});

// Health check for notification services
router.get('/health', verifyToken, async (req, res) => {
  try {
    const twilioConfigured = !!(process.env.TWILIO_ACCOUNT_SID && 
                                process.env.TWILIO_AUTH_TOKEN && 
                                process.env.TWILIO_PHONE_NUMBER);
    
    const emailConfigured = !!(process.env.EMAIL_USER && 
                               process.env.EMAIL_PASSWORD);

    const io = req.app.get('io');
    const socketIOActive = !!io;

    res.json({
      success: true,
      status: 'healthy',
      services: {
        twilio: {
          configured: twilioConfigured,
          accountSid: process.env.TWILIO_ACCOUNT_SID ? '✅ Set' : '❌ Not set',
          phoneNumber: process.env.TWILIO_PHONE_NUMBER || '❌ Not set'
        },
        email: {
          configured: emailConfigured,
          user: process.env.EMAIL_USER || '❌ Not set'
        },
        socketIO: {
          active: socketIOActive,
          status: socketIOActive ? '✅ Connected' : '❌ Not connected'
        },
        cronJob: {
          active: appointmentReminderJob.getStatus().active,
          status: appointmentReminderJob.getStatus()
        }
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error checking notification health:', error);
    res.status(500).json({ 
      message: 'Error checking notification health', 
      error: error.message 
    });
  }
});

// Run reminder job manually (for testing)
router.post('/run-reminder-job', verifyToken, async (req, res) => {
  try {
    console.log('🧪 Manually triggering reminder job...');
    
    await appointmentReminderJob.runNow();
    
    res.json({
      success: true,
      message: 'Reminder job executed successfully',
      status: appointmentReminderJob.getStatus(),
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error running reminder job:', error);
    res.status(500).json({ 
      message: 'Error running reminder job', 
      error: error.message 
    });
  }
});

module.exports = router;
