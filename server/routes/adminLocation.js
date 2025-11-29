const express = require('express');
const router = express.Router();
const Appointment = require('../models/Appointment');
const { verifyToken } = require('../middleware/auth');
const locationService = require('../services/locationService');

// Middleware to verify admin role
const verifyAdmin = (req, res, next) => {
  console.log('🔍 Admin verification - User object:', req.user);
  console.log('🔍 Admin verification - User role:', req.user?.role);
  
  if (req.user.role !== 'admin') {
    console.log('❌ Access denied - User is not admin:', req.user.role);
    return res.status(403).json({ 
      message: 'Access denied. Admin only.',
      currentRole: req.user.role,
      requiredRole: 'admin'
    });
  }
  console.log('✅ Admin verification passed');
  next();
};

/**
 * GET /api/admin/active-patient-locations
 * Get locations of patients within next 5 tokens
 */
router.get('/active-patient-locations', verifyToken, verifyAdmin, async (req, res) => {
  try {
    // Get all pending appointments ordered by token number
    const appointments = await Appointment.find({
      status: { $in: ['scheduled', 'waiting'] }
    })
      .populate('patient', 'name email phone')
      .populate('doctor', 'name specialization')
      .sort({ date: 1, tokenNumber: 1 })
      .lean();

    if (!appointments || appointments.length === 0) {
      return res.json({ 
        message: 'No active appointments',
        patients: [] 
      });
    }

    // Group appointments by doctor to find queue positions
    const doctorQueues = {};
    appointments.forEach(apt => {
      const doctorId = apt.doctor._id.toString();
      if (!doctorQueues[doctorId]) {
        doctorQueues[doctorId] = [];
      }
      doctorQueues[doctorId].push(apt);
    });

    // Find patients within next 5 tokens for each doctor
    const activePatients = [];
    
    for (const doctorId in doctorQueues) {
      const queue = doctorQueues[doctorId];
      
      // Get next 5 appointments in queue
      const next5Appointments = queue.slice(0, 5);
      
      next5Appointments.forEach((apt, index) => {
        const patientId = apt.patient._id.toString();
        const location = locationService.getPatientLocation(patientId);
        
        // Calculate distance if location exists
        let locationData = null;
        if (location) {
          // Get hospital location from locationService
          const hospitalLat = locationService.HOSPITAL_LOCATION.lat;
          const hospitalLng = locationService.HOSPITAL_LOCATION.lng;
          
          // Calculate distance with correct parameters (lat1, lon1, lat2, lon2)
          const distance = locationService.calculateDistance(
            location.latitude,
            location.longitude,
            hospitalLat,
            hospitalLng
          );
          
          // Calculate ETA (rough estimate: 3 minutes per km)
          const distanceInKm = distance / 1000;
          const estimatedETA = Math.round(distanceInKm * 3); // minutes
          
          locationData = {
            latitude: location.latitude,
            longitude: location.longitude,
            accuracy: location.accuracy || 0,
            distance: distance,
            distanceInKm: distanceInKm.toFixed(2),
            eta: estimatedETA,
            lastUpdate: location.timestamp,
            trackingEnabled: true
          };
        }
        
        activePatients.push({
          appointmentId: apt._id,
          patientId: apt.patient._id,
          patientName: apt.patient.name,
          patientPhone: apt.patient.phone,
          patientEmail: apt.patient.email,
          doctorId: apt.doctor._id,
          doctorName: apt.doctor.name,
          doctorSpecialization: apt.doctor.specialization,
          tokenNumber: apt.tokenNumber,
          queuePosition: index + 1,
          appointmentDate: apt.date,
          status: apt.status,
          location: locationData
        });
      });
    }

    // Sort by queue position and distance (closest first)
    activePatients.sort((a, b) => {
      // Prioritize by queue position first
      if (a.queuePosition !== b.queuePosition) {
        return a.queuePosition - b.queuePosition;
      }
      
      // Then by distance (if available)
      const distA = a.location?.distance || Infinity;
      const distB = b.location?.distance || Infinity;
      return distA - distB;
    });

    res.json({
      message: 'Active patient locations retrieved successfully',
      count: activePatients.length,
      patients: activePatients
    });

  } catch (error) {
    console.error('Error fetching active patient locations:', error);
    res.status(500).json({ 
      message: 'Failed to fetch patient locations',
      error: error.message 
    });
  }
});

/**
 * GET /api/admin/patient-location/:patientId
 * Get specific patient's location details
 */
router.get('/patient-location/:patientId', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { patientId } = req.params;
    
    const location = locationService.getPatientLocation(patientId);
    
    if (!location) {
      return res.status(404).json({ 
        message: 'Location not found for this patient',
        trackingActive: false
      });
    }

    // Get hospital location
    const hospitalLat = locationService.HOSPITAL_LOCATION.lat;
    const hospitalLng = locationService.HOSPITAL_LOCATION.lng;
    
    // Calculate distance with correct parameters
    const distance = locationService.calculateDistance(
      location.latitude,
      location.longitude,
      hospitalLat,
      hospitalLng
    );

    const proximityCheck = locationService.isPatientNearHospital(
      location.latitude,
      location.longitude
    );

    res.json({
      message: 'Patient location retrieved successfully',
      location: {
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy || 0,
        distance: distance,
        distanceInKm: (distance / 1000).toFixed(2),
        eta: Math.round((distance / 1000) * 3), // 3 min per km
        lastUpdate: location.timestamp,
        trackingEnabled: true,
        isNearHospital: proximityCheck.isNear
      }
    });

  } catch (error) {
    console.error('Error fetching patient location:', error);
    res.status(500).json({ 
      message: 'Failed to fetch patient location',
      error: error.message 
    });
  }
});

/**
 * GET /api/admin/location-statistics
 * Get statistics about patient locations
 */
router.get('/location-statistics', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const appointments = await Appointment.find({
      status: { $in: ['scheduled', 'waiting'] }
    }).lean();

    const stats = {
      totalActiveAppointments: appointments.length,
      patientsWithTracking: 0,
      patientsNearHospital: 0,
      patientsEnRoute: 0,
      averageDistance: 0,
      averageETA: 0
    };

    let totalDistance = 0;
    let totalETA = 0;
    let trackingCount = 0;

    appointments.forEach(apt => {
      const patientId = apt.patient.toString();
      const location = locationService.getPatientLocation(patientId);
      
      if (location) {
        stats.patientsWithTracking++;
        trackingCount++;
        
        // Get hospital location
        const hospitalLat = locationService.HOSPITAL_LOCATION.lat;
        const hospitalLng = locationService.HOSPITAL_LOCATION.lng;
        
        // Calculate distance with correct parameters
        const distance = locationService.calculateDistance(
          location.latitude,
          location.longitude,
          hospitalLat,
          hospitalLng
        );
        
        totalDistance += distance;
        
        // Calculate ETA (3 minutes per km)
        const eta = Math.round((distance / 1000) * 3);
        totalETA += eta;
        
        if (distance < 500) {
          stats.patientsNearHospital++;
        } else if (distance < 10000) {
          stats.patientsEnRoute++;
        }
      }
    });

    if (trackingCount > 0) {
      stats.averageDistance = Math.round(totalDistance / trackingCount);
      stats.averageETA = Math.round(totalETA / trackingCount);
    }

    res.json({
      message: 'Location statistics retrieved successfully',
      statistics: stats
    });

  } catch (error) {
    console.error('Error fetching location statistics:', error);
    res.status(500).json({ 
      message: 'Failed to fetch statistics',
      error: error.message 
    });
  }
});

module.exports = router;
