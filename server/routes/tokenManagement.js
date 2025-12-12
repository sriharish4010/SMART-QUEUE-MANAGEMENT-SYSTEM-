const express = require('express');
const router = express.Router();
const { verifyToken, authorizeRole } = require('../middleware/auth');
const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const locationService = require('../services/locationService');

/**
 * GET /api/admin/tokens/overview
 * Get comprehensive token overview and statistics
 */
router.get('/overview', verifyToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { date } = req.query;
    
    // Default to today if no date provided
    const targetDate = date ? new Date(date) : new Date();
    targetDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(targetDate);
    nextDay.setDate(nextDay.getDate() + 1);

    console.log('📊 Fetching token overview for:', targetDate.toDateString());

    // Get all appointments for the day
    const appointments = await Appointment.find({
      date: { $gte: targetDate, $lt: nextDay }
    })
      .populate('patient', 'name phone email age gender')
      .populate('doctor', 'name specialization')
      .sort({ tokenNumber: 1 });

    // Calculate statistics
    const stats = {
      totalTokens: appointments.length,
      scheduled: 0,
      waiting: 0,
      inProgress: 0,
      completed: 0,
      cancelled: 0,
      skipped: 0,
      confirmed: 0,
      pending: 0,
      noShow: 0,
      skippedByLocation: 0,
      arrivedPatients: 0,
      notArrived: 0,
      byDoctor: {},
      byStatus: {},
      byTimeSlot: {},
      locationCheckStats: {
        withinRange: 0,
        tooFar: 0,
        noLocationData: 0,
        notChecked: 0
      }
    };

    // Process each appointment
    appointments.forEach(apt => {
      // Status counts with proper field mapping
      const status = apt.status;
      if (status === 'scheduled') stats.scheduled++;
      if (status === 'waiting') stats.waiting++;
      if (status === 'in-progress') stats.inProgress++;
      if (status === 'completed') stats.completed++;
      if (status === 'cancelled') stats.cancelled++;
      
      // Map to frontend expected fields
      if (status === 'scheduled' || status === 'waiting') {
        stats.pending++;
        if (apt.arrivalNotified || apt.arrivedAt) {
          stats.confirmed++;
        }
      }
      
      // Location-based skip count
      if (apt.locationCheckResult === 'too_far' || apt.locationCheckResult === 'no_location_data') {
        stats.skippedByLocation++;
        stats.skipped++;
      }
      
      // No-show detection - scheduled/waiting but not arrived and past appointment time
      const now = new Date();
      if ((status === 'scheduled' || status === 'waiting') && !apt.arrivalNotified && !apt.arrivedAt) {
        // Check if appointment time has passed (simple check)
        const aptDate = new Date(apt.date);
        if (aptDate < now) {
          stats.noShow++;
        }
      }
      
      // Arrival status
      if (apt.arrivalNotified || apt.arrivedAt) {
        stats.arrivedPatients++;
      } else if (apt.status === 'scheduled' || apt.status === 'waiting') {
        stats.notArrived++;
      }
      
      // By doctor
      const doctorName = apt.doctor?.name || 'Unknown';
      if (!stats.byDoctor[doctorName]) {
        stats.byDoctor[doctorName] = {
          total: 0,
          scheduled: 0,
          waiting: 0,
          inProgress: 0,
          completed: 0,
          cancelled: 0
        };
      }
      stats.byDoctor[doctorName].total++;
      stats.byDoctor[doctorName][apt.status]++;
      
      // By time slot
      const timeSlot = apt.timeSlot || 'Not specified';
      if (!stats.byTimeSlot[timeSlot]) {
        stats.byTimeSlot[timeSlot] = 0;
      }
      stats.byTimeSlot[timeSlot]++;
      
      // Location check stats
      if (apt.locationCheckResult) {
        stats.locationCheckStats[apt.locationCheckResult]++;
      }
    });

    res.json({
      success: true,
      date: targetDate,
      stats,
      appointments: appointments.map(apt => ({
        id: apt._id,
        tokenNumber: apt.tokenNumber,
        patient: {
          id: apt.patient?._id,
          name: apt.patient?.name,
          phone: apt.patient?.phone,
          age: apt.patient?.age,
          gender: apt.patient?.gender
        },
        doctor: {
          id: apt.doctor?._id,
          name: apt.doctor?.name,
          specialization: apt.doctor?.specialization
        },
        timeSlot: apt.timeSlot,
        status: apt.status,
        queuePosition: apt.queuePosition,
        estimatedWaitTime: apt.estimatedWaitTime,
        arrivalNotified: apt.arrivalNotified,
        arrivedAt: apt.arrivedAt,
        locationChecked: apt.locationChecked,
        locationCheckResult: apt.locationCheckResult,
        locationCheckDistance: apt.locationCheckDistance,
        skippedReason: apt.skippedReason,
        reminderSent: apt.reminderSent,
        thirtyMinReminderSent: apt.thirtyMinReminderSent,
        createdAt: apt.createdAt,
        updatedAt: apt.updatedAt
      }))
    });
  } catch (error) {
    console.error('Error fetching token overview:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching token overview', 
      error: error.message 
    });
  }
});

/**
 * GET /api/admin/tokens/activity-log
 * Get real-time activity log of all token changes
 */
router.get('/activity-log', verifyToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { date, limit = 50 } = req.query;
    
    const targetDate = date ? new Date(date) : new Date();
    targetDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(targetDate);
    nextDay.setDate(nextDay.getDate() + 1);

    // Get appointments with recent updates
    const appointments = await Appointment.find({
      date: { $gte: targetDate, $lt: nextDay }
    })
      .populate('patient', 'name phone')
      .populate('doctor', 'name specialization')
      .sort({ updatedAt: -1 })
      .limit(parseInt(limit));

    // Format activity log
    const activityLog = appointments.map(apt => ({
      id: apt._id,
      tokenNumber: apt.tokenNumber,
      patientName: apt.patient?.name,
      doctorName: apt.doctor?.name,
      status: apt.status,
      timeSlot: apt.timeSlot,
      lastUpdate: apt.updatedAt,
      events: {
        created: apt.createdAt,
        reminderSent: apt.reminderSentAt,
        thirtyMinReminderSent: apt.thirtyMinReminderSentAt,
        arrived: apt.arrivedAt,
        locationChecked: apt.locationChecked,
        locationCheckResult: apt.locationCheckResult
      }
    }));

    res.json({
      success: true,
      date: targetDate,
      count: activityLog.length,
      activityLog
    });
  } catch (error) {
    console.error('Error fetching activity log:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching activity log', 
      error: error.message 
    });
  }
});

/**
 * GET /api/admin/tokens/:tokenId/details
 * Get detailed information about a specific token
 */
router.get('/:tokenId/details', verifyToken, authorizeRole('admin'), async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.tokenId)
      .populate('patient', 'name phone email age gender place')
      .populate('doctor', 'name specialization experience contact email');

    if (!appointment) {
      return res.status(404).json({ 
        success: false, 
        message: 'Token not found' 
      });
    }

    // Get patient's current location if available
    const patientLocation = locationService.getPatientLocation(appointment.patient._id.toString());
    
    let locationInfo = null;
    if (patientLocation) {
      const distance = locationService.calculateDistance(
        locationService.HOSPITAL_LOCATION.lat,
        locationService.HOSPITAL_LOCATION.lng,
        patientLocation.latitude,
        patientLocation.longitude
      );
      
      locationInfo = {
        latitude: patientLocation.latitude,
        longitude: patientLocation.longitude,
        distanceFromHospital: Math.round(distance),
        lastUpdated: patientLocation.timestamp,
        isNearHospital: distance <= locationService.HOSPITAL_LOCATION.radius
      };
    }

    res.json({
      success: true,
      token: {
        id: appointment._id,
        tokenNumber: appointment.tokenNumber,
        date: appointment.date,
        timeSlot: appointment.timeSlot,
        status: appointment.status,
        queuePosition: appointment.queuePosition,
        estimatedWaitTime: appointment.estimatedWaitTime,
        description: appointment.description,
        patient: appointment.patient,
        doctor: appointment.doctor,
        timeline: {
          created: appointment.createdAt,
          reminderSent: appointment.reminderSentAt,
          thirtyMinReminderSent: appointment.thirtyMinReminderSentAt,
          locationChecked: appointment.locationChecked,
          locationCheckResult: appointment.locationCheckResult,
          locationCheckDistance: appointment.locationCheckDistance,
          arrived: appointment.arrivedAt,
          arrivalNotified: appointment.arrivalNotified,
          lastUpdated: appointment.updatedAt
        },
        currentLocation: locationInfo,
        skippedReason: appointment.skippedReason
      }
    });
  } catch (error) {
    console.error('Error fetching token details:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching token details', 
      error: error.message 
    });
  }
});

/**
 * GET /api/admin/tokens/real-time
 * Get real-time token status for monitoring dashboard
 */
router.get('/real-time', verifyToken, authorizeRole('admin'), async (req, res) => {
  try {
    const now = new Date();
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Get active appointments (scheduled, waiting, in-progress)
    const activeAppointments = await Appointment.find({
      date: { $gte: today, $lt: tomorrow },
      status: { $in: ['scheduled', 'waiting', 'in-progress'] }
    })
      .populate('patient', 'name phone')
      .populate('doctor', 'name specialization')
      .sort({ queuePosition: 1 });

    // Get all patient locations
    const patientLocations = locationService.getAllPatientLocations();
    
    // Enrich appointments with location data
    const enrichedAppointments = activeAppointments.map(apt => {
      const patientLocation = patientLocations.find(
        loc => loc.patientId === apt.patient._id.toString()
      );
      
      let locationData = null;
      if (patientLocation) {
        const distance = locationService.calculateDistance(
          locationService.HOSPITAL_LOCATION.lat,
          locationService.HOSPITAL_LOCATION.lng,
          patientLocation.latitude,
          patientLocation.longitude
        );
        
        locationData = {
          distance: Math.round(distance),
          isNear: distance <= locationService.HOSPITAL_LOCATION.radius,
          lastUpdate: patientLocation.timestamp
        };
      }
      
      return {
        id: apt._id,
        tokenNumber: apt.tokenNumber,
        patientName: apt.patient?.name,
        patientPhone: apt.patient?.phone,
        doctorName: apt.doctor?.name,
        specialization: apt.doctor?.specialization,
        timeSlot: apt.timeSlot,
        status: apt.status,
        queuePosition: apt.queuePosition,
        estimatedWaitTime: apt.estimatedWaitTime,
        arrived: apt.arrivalNotified,
        location: locationData
      };
    });

    res.json({
      success: true,
      timestamp: now,
      activeTokens: enrichedAppointments.length,
      tokens: enrichedAppointments
    });
  } catch (error) {
    console.error('Error fetching real-time tokens:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching real-time data', 
      error: error.message 
    });
  }
});

/**
 * PATCH /api/admin/tokens/:tokenId/status
 * Update token status (admin override)
 */
router.patch('/:tokenId/status', verifyToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { status, reason } = req.body;
    
    const appointment = await Appointment.findById(req.params.tokenId);
    
    if (!appointment) {
      return res.status(404).json({ 
        success: false, 
        message: 'Token not found' 
      });
    }

    const oldStatus = appointment.status;
    appointment.status = status;
    
    if (reason) {
      appointment.skippedReason = reason;
    }
    
    await appointment.save();

    console.log(`✅ Admin updated token ${appointment.tokenNumber}: ${oldStatus} → ${status}`);

    res.json({
      success: true,
      message: 'Token status updated',
      token: {
        id: appointment._id,
        tokenNumber: appointment.tokenNumber,
        oldStatus,
        newStatus: status
      }
    });
  } catch (error) {
    console.error('Error updating token status:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating token status', 
      error: error.message 
    });
  }
});

/**
 * GET /api/admin/tokens/statistics
 * Get comprehensive token statistics and analytics
 */
router.get('/statistics', verifyToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const start = startDate ? new Date(startDate) : new Date();
    start.setHours(0, 0, 0, 0);
    
    const end = endDate ? new Date(endDate) : new Date();
    end.setHours(23, 59, 59, 999);

    // Aggregate statistics
    const [
      totalTokens,
      statusBreakdown,
      doctorPerformance,
      hourlyDistribution,
      locationSkipStats
    ] = await Promise.all([
      // Total tokens in date range
      Appointment.countDocuments({
        date: { $gte: start, $lte: end }
      }),
      
      // Status breakdown
      Appointment.aggregate([
        { $match: { date: { $gte: start, $lte: end } } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      
      // Doctor performance
      Appointment.aggregate([
        { $match: { date: { $gte: start, $lte: end } } },
        {
          $group: {
            _id: '$doctor',
            total: { $sum: 1 },
            completed: {
              $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
            },
            cancelled: {
              $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] }
            }
          }
        },
        {
          $lookup: {
            from: 'doctors',
            localField: '_id',
            foreignField: '_id',
            as: 'doctorInfo'
          }
        }
      ]),
      
      // Hourly distribution
      Appointment.aggregate([
        { $match: { date: { $gte: start, $lte: end } } },
        {
          $group: {
            _id: { $substr: ['$timeSlot', 0, 2] },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),
      
      // Location-based skip statistics
      Appointment.aggregate([
        { 
          $match: { 
            date: { $gte: start, $lte: end },
            locationCheckResult: { $exists: true }
          } 
        },
        {
          $group: {
            _id: '$locationCheckResult',
            count: { $sum: 1 }
          }
        }
      ])
    ]);

    // Calculate completion rate
    const completedCount = statusBreakdown.find(s => s._id === 'completed')?.count || 0;
    const completionRate = totalTokens > 0 ? ((completedCount / totalTokens) * 100).toFixed(2) : 0;

    res.json({
      success: true,
      dateRange: { start, end },
      summary: {
        totalTokens,
        completionRate: parseFloat(completionRate),
        statusBreakdown: statusBreakdown.reduce((acc, s) => {
          acc[s._id] = s.count;
          return acc;
        }, {})
      },
      doctorPerformance: doctorPerformance.map(d => ({
        doctor: d.doctorInfo[0]?.name || 'Unknown',
        specialization: d.doctorInfo[0]?.specialization,
        total: d.total,
        completed: d.completed,
        cancelled: d.cancelled,
        completionRate: d.total > 0 ? ((d.completed / d.total) * 100).toFixed(2) : 0
      })),
      hourlyDistribution: hourlyDistribution.map(h => ({
        hour: h._id,
        count: h.count
      })),
      locationSkipStats: locationSkipStats.reduce((acc, s) => {
        acc[s._id] = s.count;
        return acc;
      }, {})
    });
  } catch (error) {
    console.error('Error fetching token statistics:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching statistics', 
      error: error.message 
    });
  }
});

/**
 * GET /api/admin/tokens/search
 * Search tokens by various criteria
 */
router.get('/search', verifyToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { 
      tokenNumber, 
      patientName, 
      doctorName, 
      status, 
      date,
      phone 
    } = req.query;

    console.log('Search params:', { tokenNumber, patientName, doctorName, status, date, phone });

    const query = {};
    
    if (tokenNumber) {
      // Handle token number search (with or without T prefix)
      const cleanTokenNum = tokenNumber.replace(/^T/i, '');
      query.tokenNumber = cleanTokenNum;
    }
    
    if (status) {
      query.status = status;
    }
    
    if (date) {
      const targetDate = new Date(date);
      targetDate.setHours(0, 0, 0, 0);
      const nextDay = new Date(targetDate);
      nextDay.setDate(nextDay.getDate() + 1);
      query.date = { $gte: targetDate, $lt: nextDay };
    }

    console.log('MongoDB query:', query);

    let appointments = await Appointment.find(query)
      .populate('patient', 'name phone email')
      .populate('doctor', 'name specialization')
      .sort({ date: -1, tokenNumber: 1 })
      .limit(100);

    console.log('Found appointments before filtering:', appointments.length);

    // Filter by patient name if provided
    if (patientName) {
      appointments = appointments.filter(apt =>
        apt.patient?.name.toLowerCase().includes(patientName.toLowerCase())
      );
    }

    // Filter by doctor name if provided
    if (doctorName) {
      appointments = appointments.filter(apt =>
        apt.doctor?.name.toLowerCase().includes(doctorName.toLowerCase())
      );
    }

    // Filter by phone if provided
    if (phone) {
      appointments = appointments.filter(apt =>
        apt.patient?.phone && apt.patient.phone.includes(phone)
      );
    }

    console.log('Found appointments after filtering:', appointments.length);

    res.json({
      success: true,
      count: appointments.length,
      results: appointments.map(apt => ({
        id: apt._id,
        tokenNumber: apt.tokenNumber,
        patientName: apt.patient?.name,
        patientPhone: apt.patient?.phone,
        doctorName: apt.doctor?.name,
        specialization: apt.doctor?.specialization,
        date: apt.date,
        timeSlot: apt.timeSlot,
        status: apt.status,
        queuePosition: apt.queuePosition
      }))
    });
  } catch (error) {
    console.error('Error searching tokens:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error searching tokens', 
      error: error.message 
    });
  }
});

module.exports = router;
