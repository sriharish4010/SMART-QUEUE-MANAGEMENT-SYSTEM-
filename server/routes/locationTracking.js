const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const locationService = require('../services/locationService');
const notificationService = require('../services/notificationService');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');

// Update patient location
router.post('/update-location', verifyToken, async (req, res) => {
  try {
    const { appointmentId, latitude, longitude } = req.body;
    const patientId = req.user.userId || req.user.id;

    // Update location in service
    const locationData = locationService.updatePatientLocation(patientId, {
      latitude,
      longitude
    });

    // Check if patient is near hospital
    const proximityCheck = locationService.isPatientNearHospital(latitude, longitude);

    // Get appointment details
    const appointment = await Appointment.findById(appointmentId)
      .populate('doctor')
      .populate('patient');

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    // Get travel time estimate
    const travelTime = await locationService.getEstimatedTravelTime(latitude, longitude);

    // If patient is near hospital and hasn't been notified, send notification
    if (proximityCheck.isNear && !appointment.arrivalNotified) {
      // Notify doctor
      const io = req.app.get('io');
      io.to(`doctor-${appointment.doctor._id}`).emit('patient-arrived', {
        patientId: patientId,
        patientName: appointment.patient.name,
        appointmentId: appointmentId,
        tokenNumber: appointment.tokenNumber,
        distance: proximityCheck.distance
      });

      // Send email notification to doctor
      await notificationService.notifyDoctorOfPatientArrival(
        appointment.doctor,
        appointment.patient,
        appointment
      );

      // Mark as notified
      appointment.arrivalNotified = true;
      appointment.arrivedAt = new Date();
      await appointment.save();

      console.log(`✅ Patient ${appointment.patient.name} arrived - Doctor notified`);
    }

    res.json({
      success: true,
      location: locationData,
      proximity: proximityCheck,
      travelTime,
      notified: proximityCheck.isNear
    });
  } catch (error) {
    console.error('Error updating location:', error);
    res.status(500).json({ message: 'Error updating location', error: error.message });
  }
});

// Get estimated travel time
router.post('/travel-time', verifyToken, async (req, res) => {
  try {
    const { latitude, longitude } = req.body;

    const travelTime = await locationService.getEstimatedTravelTime(latitude, longitude);
    const address = await locationService.getAddressFromCoordinates(latitude, longitude);

    res.json({
      travelTime,
      currentAddress: address.address,
      hospitalLocation: locationService.HOSPITAL_LOCATION
    });
  } catch (error) {
    console.error('Error calculating travel time:', error);
    res.status(500).json({ message: 'Error calculating travel time', error: error.message });
  }
});

// Send appointment reminder (can be called manually or scheduled)
router.post('/send-reminder/:appointmentId', verifyToken, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.appointmentId)
      .populate('doctor')
      .populate('patient');

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    const result = await notificationService.sendAppointmentReminder(appointment);

    res.json({
      success: true,
      message: 'Reminder sent successfully',
      result
    });
  } catch (error) {
    console.error('Error sending reminder:', error);
    res.status(500).json({ message: 'Error sending reminder', error: error.message });
  }
});

// Send "Your Turn" notification
router.post('/notify-your-turn/:appointmentId', verifyToken, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.appointmentId)
      .populate('doctor')
      .populate('patient');

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    // Send notification
    const result = await notificationService.sendYourTurnNotification(appointment);

    // Emit socket event
    const io = req.app.get('io');
    io.to(`patient-${appointment.patient._id}`).emit('your-turn', {
      appointmentId: appointment._id,
      tokenNumber: appointment.tokenNumber,
      doctorName: appointment.doctor.name
    });

    res.json({
      success: true,
      message: 'Notification sent successfully',
      result
    });
  } catch (error) {
    console.error('Error sending notification:', error);
    res.status(500).json({ message: 'Error sending notification', error: error.message });
  }
});

// Send queue position update
router.post('/queue-alert/:appointmentId', verifyToken, async (req, res) => {
  try {
    const { position } = req.body;
    const appointment = await Appointment.findById(req.params.appointmentId)
      .populate('doctor')
      .populate('patient');

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    const result = await notificationService.sendQueueAlert(appointment, position);

    // Emit socket event
    const io = req.app.get('io');
    io.to(`patient-${appointment.patient._id}`).emit('queue-update', {
      appointmentId: appointment._id,
      position,
      tokenNumber: appointment.tokenNumber
    });

    res.json({
      success: true,
      message: 'Queue alert sent successfully',
      result
    });
  } catch (error) {
    console.error('Error sending queue alert:', error);
    res.status(500).json({ message: 'Error sending queue alert', error: error.message });
  }
});

// Get all patient locations (for doctor dashboard)
router.get('/patient-locations', verifyToken, async (req, res) => {
  try {
    const locations = locationService.getAllPatientLocations();
    res.json(locations);
  } catch (error) {
    console.error('Error fetching locations:', error);
    res.status(500).json({ message: 'Error fetching locations', error: error.message });
  }
});

module.exports = router;
