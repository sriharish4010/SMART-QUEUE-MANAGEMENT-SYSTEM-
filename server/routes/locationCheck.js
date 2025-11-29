const express = require('express');
const router = express.Router();
const { verifyToken, authorizeRole } = require('../middleware/auth');
const locationCheckJob = require('../jobs/locationCheckJob');
const Appointment = require('../models/Appointment');

// Get location check job status
router.get('/status', verifyToken, authorizeRole('admin', 'doctor'), async (req, res) => {
  try {
    const status = locationCheckJob.getStatus();
    res.json({
      success: true,
      status
    });
  } catch (error) {
    console.error('Error getting location check status:', error);
    res.status(500).json({ message: 'Error getting status', error: error.message });
  }
});

// Manually trigger location check
router.post('/run-now', verifyToken, authorizeRole('admin', 'doctor'), async (req, res) => {
  try {
    console.log('🧪 Manual location check triggered by:', req.user.userId);
    
    // Run the job
    await locationCheckJob.runNow();
    
    res.json({
      success: true,
      message: 'Location check completed',
      status: locationCheckJob.getStatus()
    });
  } catch (error) {
    console.error('Error running location check:', error);
    res.status(500).json({ message: 'Error running location check', error: error.message });
  }
});

// Get appointments that were skipped due to location
router.get('/skipped-appointments', verifyToken, authorizeRole('admin', 'doctor'), async (req, res) => {
  try {
    const { date } = req.query;
    
    let query = {
      status: 'cancelled',
      locationCheckResult: { $in: ['too_far', 'no_location_data'] }
    };
    
    if (date) {
      const appointmentDate = new Date(date);
      appointmentDate.setHours(0, 0, 0, 0);
      const nextDay = new Date(appointmentDate);
      nextDay.setDate(nextDay.getDate() + 1);
      
      query.date = {
        $gte: appointmentDate,
        $lt: nextDay
      };
    }
    
    const appointments = await Appointment.find(query)
      .populate('patient', 'name phone email')
      .populate('doctor', 'name specialization')
      .sort({ date: -1, tokenNumber: 1 });
    
    res.json({
      success: true,
      count: appointments.length,
      appointments
    });
  } catch (error) {
    console.error('Error fetching skipped appointments:', error);
    res.status(500).json({ message: 'Error fetching appointments', error: error.message });
  }
});

// Get location check history for a specific appointment
router.get('/appointment/:id/history', verifyToken, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('patient', 'name phone')
      .populate('doctor', 'name specialization');
    
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }
    
    res.json({
      success: true,
      appointment: {
        tokenNumber: appointment.tokenNumber,
        timeSlot: appointment.timeSlot,
        status: appointment.status,
        locationChecked: appointment.locationChecked,
        locationCheckResult: appointment.locationCheckResult,
        locationCheckDistance: appointment.locationCheckDistance,
        skippedReason: appointment.skippedReason,
        patient: appointment.patient,
        doctor: appointment.doctor
      }
    });
  } catch (error) {
    console.error('Error fetching appointment history:', error);
    res.status(500).json({ message: 'Error fetching history', error: error.message });
  }
});

module.exports = router;
