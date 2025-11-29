const Appointment = require('../models/Appointment');
const notificationService = require('./notificationService');

/**
 * Queue Management Service
 * Handles automatic queue position calculations and notifications
 */

/**
 * Calculate queue positions for all waiting appointments of a doctor
 * @param {String} doctorId - Doctor's ID
 * @param {Date} date - Appointment date
 */
const updateQueuePositions = async (doctorId, date) => {
  try {
    // Get start and end of the day
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    // Find all appointments for this doctor on this date
    // that are scheduled, waiting, or in-progress
    const appointments = await Appointment.find({
      doctor: doctorId,
      date: {
        $gte: startOfDay,
        $lte: endOfDay
      },
      status: { $in: ['scheduled', 'waiting', 'in-progress'] }
    })
      .populate('patient', 'name phone email')
      .sort({ tokenNumber: 1 }); // Sort by token number

    // Update queue positions
    let position = 1;
    const updates = [];

    for (const appointment of appointments) {
      const oldPosition = appointment.queuePosition;
      appointment.queuePosition = position;
      
      // Calculate estimated wait time (15 minutes per person ahead)
      appointment.estimatedWaitTime = (position - 1) * 15;
      
      await appointment.save();

      updates.push({
        appointmentId: appointment._id,
        tokenNumber: appointment.tokenNumber,
        patientName: appointment.patient.name,
        oldPosition,
        newPosition: position,
        estimatedWaitTime: appointment.estimatedWaitTime
      });

      position++;
    }

    return updates;
  } catch (error) {
    console.error('Error updating queue positions:', error);
    throw error;
  }
};

/**
 * Handle appointment status change and trigger notifications
 * @param {Object} appointment - The appointment that changed status
 * @param {String} oldStatus - Previous status
 * @param {String} newStatus - New status
 * @param {Object} io - Socket.IO instance
 */
const handleAppointmentStatusChange = async (appointment, oldStatus, newStatus, io) => {
  try {
    console.log(`📋 Appointment ${appointment.tokenNumber} status changed: ${oldStatus} → ${newStatus}`);

    // Populate if not already populated
    if (!appointment.populated('patient')) {
      await appointment.populate('patient', 'name phone email');
    }
    if (!appointment.populated('doctor')) {
      await appointment.populate('doctor', 'name email');
    }

    // If appointment is completed or cancelled, update queue for other patients
    if ((oldStatus !== 'completed' && newStatus === 'completed') ||
        (oldStatus !== 'cancelled' && newStatus === 'cancelled')) {
      
      console.log('🔄 Updating queue positions for other patients...');
      
      const updates = await updateQueuePositions(appointment.doctor._id, appointment.date);
      
      console.log(`✅ Queue updated: ${updates.length} appointments affected`);

      // Send notifications to affected patients
      for (const update of updates) {
        // Skip the current appointment
        if (update.appointmentId.toString() === appointment._id.toString()) {
          continue;
        }

        // Get the appointment with patient data
        const apt = await Appointment.findById(update.appointmentId)
          .populate('patient', 'name phone email')
          .populate('doctor', 'name');

        if (!apt || !apt.patient) continue;

        // Send notification if position is 3 or less
        if (update.newPosition <= 3) {
          try {
            await notificationService.sendQueueAlert(apt, update.newPosition);
            console.log(`📱 Queue alert sent to ${apt.patient.name} (Position: ${update.newPosition})`);
          } catch (error) {
            console.error(`Error sending queue alert:`, error.message);
          }
        }

        // Emit Socket.IO event for real-time updates
        if (io) {
          io.to(`patient-${apt.patient._id}`).emit('queue-update', {
            appointmentId: apt._id,
            tokenNumber: apt.tokenNumber,
            position: update.newPosition,
            estimatedWaitTime: update.estimatedWaitTime,
            ahead: update.newPosition - 1,
            message: update.newPosition === 1 
              ? "You're next! Please be ready." 
              : `You're ${update.newPosition} in line. ${update.estimatedWaitTime} min wait.`
          });
        }
      }
    }

    // If appointment is now in-progress, send "Your Turn" notification
    if (oldStatus !== 'in-progress' && newStatus === 'in-progress') {
      if (!appointment.yourTurnNotified) {
        console.log(`🎉 Sending "Your Turn" notification to ${appointment.patient.name}`);
        
        try {
          await notificationService.sendYourTurnNotification(appointment);
          
          appointment.yourTurnNotified = true;
          await appointment.save();

          // Emit Socket.IO event
          if (io) {
            io.to(`patient-${appointment.patient._id}`).emit('your-turn', {
              appointmentId: appointment._id,
              tokenNumber: appointment.tokenNumber,
              doctorName: appointment.doctor.name,
              message: `It's your turn! Dr. ${appointment.doctor.name} is ready to see you.`
            });
          }

          console.log(`✅ "Your Turn" notification sent successfully`);
        } catch (error) {
          console.error('Error sending your turn notification:', error.message);
        }
      }
    }

    return true;
  } catch (error) {
    console.error('Error handling appointment status change:', error);
    throw error;
  }
};

/**
 * Get current queue status for a doctor on a specific date
 * @param {String} doctorId - Doctor's ID
 * @param {Date} date - Date to check
 */
const getQueueStatus = async (doctorId, date) => {
  try {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const appointments = await Appointment.find({
      doctor: doctorId,
      date: {
        $gte: startOfDay,
        $lte: endOfDay
      }
    })
      .populate('patient', 'name')
      .sort({ tokenNumber: 1 });

    const statusCounts = {
      total: appointments.length,
      scheduled: 0,
      waiting: 0,
      inProgress: 0,
      completed: 0,
      cancelled: 0
    };

    const queue = [];

    for (const apt of appointments) {
      statusCounts[apt.status.replace('-', '')]++;
      
      if (['scheduled', 'waiting', 'in-progress'].includes(apt.status)) {
        queue.push({
          tokenNumber: apt.tokenNumber,
          patientName: apt.patient?.name || 'Unknown',
          status: apt.status,
          position: apt.queuePosition,
          estimatedWaitTime: apt.estimatedWaitTime
        });
      }
    }

    return {
      date: date.toDateString(),
      statusCounts,
      currentQueue: queue,
      nextToken: queue.length > 0 ? queue[0].tokenNumber : null
    };
  } catch (error) {
    console.error('Error getting queue status:', error);
    throw error;
  }
};

module.exports = {
  updateQueuePositions,
  handleAppointmentStatusChange,
  getQueueStatus
};
