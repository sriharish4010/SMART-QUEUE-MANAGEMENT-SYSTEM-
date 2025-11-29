const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');

/**
 * GET /api/admin/statistics
 * Get real-time statistics for admin dashboard
 */
router.get('/statistics', verifyToken, async (req, res) => {
  try {
    console.log('📊 Fetching admin statistics...');

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Get counts for various statistics
    const [
      totalAppointments,
      todayAppointments,
      scheduledToday,
      completedToday,
      cancelledToday,
      inProgressToday,
      totalPatients,
      totalDoctors,
      activeDoctors,
      recentAppointments
    ] = await Promise.all([
      // Total appointments ever
      Appointment.countDocuments(),
      
      // Today's appointments (all statuses)
      Appointment.countDocuments({
        date: { $gte: today, $lt: tomorrow }
      }),
      
      // Scheduled today
      Appointment.countDocuments({
        date: { $gte: today, $lt: tomorrow },
        status: 'scheduled'
      }),
      
      // Completed today
      Appointment.countDocuments({
        date: { $gte: today, $lt: tomorrow },
        status: 'completed'
      }),
      
      // Cancelled today
      Appointment.countDocuments({
        date: { $gte: today, $lt: tomorrow },
        status: 'cancelled'
      }),
      
      // In progress today
      Appointment.countDocuments({
        date: { $gte: today, $lt: tomorrow },
        status: 'in-progress'
      }),
      
      // Total patients
      Patient.countDocuments(),
      
      // Total doctors
      Doctor.countDocuments(),
      
      // Active doctors (those with appointments today)
      Appointment.distinct('doctor', {
        date: { $gte: today, $lt: tomorrow }
      }),
      
      // Recent appointments (last 10)
      Appointment.find()
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('patient', 'name')
        .populate('doctor', 'name specialization')
    ]);

    // Calculate average wait time for completed appointments today
    const completedAppointmentsToday = await Appointment.find({
      date: { $gte: today, $lt: tomorrow },
      status: 'completed',
      arrivedAt: { $exists: true },
      updatedAt: { $exists: true }
    });

    let totalWaitTime = 0;
    let waitTimeCount = 0;

    for (const apt of completedAppointmentsToday) {
      if (apt.arrivedAt && apt.updatedAt) {
        const waitTime = (apt.updatedAt - apt.arrivedAt) / (1000 * 60); // Convert to minutes
        if (waitTime > 0 && waitTime < 300) { // Ignore unrealistic wait times (< 5 hours)
          totalWaitTime += waitTime;
          waitTimeCount++;
        }
      }
    }

    const averageWaitTime = waitTimeCount > 0 
      ? Math.round(totalWaitTime / waitTimeCount) 
      : 0;

    // Calculate completion rate today
    const completionRate = todayAppointments > 0
      ? Math.round((completedToday / todayAppointments) * 100)
      : 0;

    // Get appointments by status for today
    const appointmentsByStatus = {
      scheduled: scheduledToday,
      inProgress: inProgressToday,
      completed: completedToday,
      cancelled: cancelledToday
    };

    // Get appointments by hour (for today)
    const appointmentsByHour = await Appointment.aggregate([
      {
        $match: {
          date: { $gte: today, $lt: tomorrow }
        }
      },
      {
        $group: {
          _id: { $hour: '$createdAt' },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    // Peak hour
    const peakHour = appointmentsByHour.length > 0
      ? appointmentsByHour.reduce((max, hour) => hour.count > max.count ? hour : max, appointmentsByHour[0])
      : null;

    const statistics = {
      overview: {
        totalAppointments,
        todayAppointments,
        totalPatients,
        totalDoctors,
        activeDoctors: activeDoctors.length
      },
      today: {
        total: todayAppointments,
        scheduled: scheduledToday,
        inProgress: inProgressToday,
        completed: completedToday,
        cancelled: cancelledToday,
        completionRate: `${completionRate}%`,
        averageWaitTime: `${averageWaitTime} min`
      },
      charts: {
        appointmentsByStatus,
        appointmentsByHour: appointmentsByHour.map(h => ({
          hour: `${h._id}:00`,
          count: h.count
        })),
        peakHour: peakHour ? {
          hour: `${peakHour._id}:00`,
          count: peakHour.count
        } : null
      },
      recentActivity: recentAppointments.map(apt => ({
        id: apt._id,
        tokenNumber: apt.tokenNumber,
        patient: apt.patient?.name || 'Unknown',
        doctor: apt.doctor?.name || 'Unknown',
        specialization: apt.doctor?.specialization || 'N/A',
        status: apt.status,
        date: apt.date,
        createdAt: apt.createdAt
      })),
      timestamp: new Date().toISOString()
    };

    console.log('✅ Statistics calculated successfully');

    res.json({
      success: true,
      statistics
    });

  } catch (error) {
    console.error('❌ Error fetching statistics:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error fetching statistics', 
      error: error.message 
    });
  }
});

/**
 * GET /api/admin/statistics/charts
 * Get detailed chart data
 */
router.get('/statistics/charts', verifyToken, async (req, res) => {
  try {
    const { period = '7' } = req.query; // Default 7 days
    const days = parseInt(period);

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    // Appointments per day
    const appointmentsPerDay = await Appointment.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
            day: { $dayOfMonth: '$date' }
          },
          count: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          },
          cancelled: {
            $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] }
          }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 }
      }
    ]);

    // Status distribution
    const statusDistribution = await Appointment.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Top doctors by appointments
    const topDoctors = await Appointment.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$doctor',
          count: { $sum: 1 }
        }
      },
      {
        $sort: { count: -1 }
      },
      {
        $limit: 5
      }
    ]);

    // Populate doctor details
    const populatedTopDoctors = await Doctor.populate(topDoctors, {
      path: '_id',
      select: 'name specialization'
    });

    res.json({
      success: true,
      charts: {
        appointmentsPerDay: appointmentsPerDay.map(d => ({
          date: `${d._id.year}-${String(d._id.month).padStart(2, '0')}-${String(d._id.day).padStart(2, '0')}`,
          total: d.count,
          completed: d.completed,
          cancelled: d.cancelled
        })),
        statusDistribution: statusDistribution.map(s => ({
          status: s._id,
          count: s.count
        })),
        topDoctors: populatedTopDoctors.map(d => ({
          doctor: d._id?.name || 'Unknown',
          specialization: d._id?.specialization || 'N/A',
          appointments: d.count
        }))
      },
      period: `Last ${days} days`
    });

  } catch (error) {
    console.error('Error fetching chart data:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error fetching chart data', 
      error: error.message 
    });
  }
});

module.exports = router;
