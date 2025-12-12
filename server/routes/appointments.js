const express = require('express');
const router = express.Router();
const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Admin = require('../models/Admin');
const Prescription = require('../models/Prescription');
const queueService = require('../services/queueService');
const notificationService = require('../services/notificationService');
const { verifyToken, authorizeRole } = require('../middleware/auth');

// Helper function to calculate time slot based on token number
// Default doctor availability: 8:00 AM - 6:00 PM
// Each token gets a 15-minute slot
const calculateTimeSlot = (tokenNumber, startTime = '08:00', slotDuration = 15) => {
  // Parse start time (format: HH:MM)
  const [startHour, startMinute] = startTime.split(':').map(Number);
  
  // Calculate minutes from start time
  const totalMinutes = (tokenNumber - 1) * slotDuration;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  
  // Calculate actual time
  let slotHour = startHour + hours;
  let slotMinute = startMinute + minutes;
  
  // Handle minute overflow
  if (slotMinute >= 60) {
    slotHour += Math.floor(slotMinute / 60);
    slotMinute = slotMinute % 60;
  }
  
  // Format time slot
  const startTimeFormatted = `${slotHour.toString().padStart(2, '0')}:${slotMinute.toString().padStart(2, '0')}`;
  
  // Calculate end time (slotDuration minutes later)
  let endHour = slotHour;
  let endMinute = slotMinute + slotDuration;
  if (endMinute >= 60) {
    endHour += Math.floor(endMinute / 60);
    endMinute = endMinute % 60;
  }
  
  const endTime = `${endHour.toString().padStart(2, '0')}:${endMinute.toString().padStart(2, '0')}`;
  
  return `${startTimeFormatted} - ${endTime}`;
};

// Helper function to get next available time slot based on current time
const getNextAvailableTimeSlot = (existingAppointments, doctorData, appointmentDate) => {
  const currentTime = new Date();
  const isToday = appointmentDate.toDateString() === currentTime.toDateString();
  
  // Doctor's working hours
  const startTime = doctorData.availabilityStart || '08:00';
  const endTime = doctorData.availabilityEnd || '18:00';
  const slotDuration = doctorData.slotDuration || 15;
  
  const [startHour, startMinute] = startTime.split(':').map(Number);
  const [endHour, endMinute] = endTime.split(':').map(Number);
  
  // If booking for today, use current time, otherwise start from doctor's start time
  let nextSlotTime;
  if (isToday) {
    // Add buffer time (30 minutes) to current time
    const bufferTime = new Date(currentTime.getTime() + 30 * 60 * 1000);
    const currentHour = bufferTime.getHours();
    const currentMinutes = bufferTime.getMinutes();
    
    // Round up to next slot interval
    const roundedMinutes = Math.ceil(currentMinutes / slotDuration) * slotDuration;
    let adjustedHour = currentHour;
    let adjustedMinutes = roundedMinutes;
    
    if (adjustedMinutes >= 60) {
      adjustedHour += Math.floor(adjustedMinutes / 60);
      adjustedMinutes = adjustedMinutes % 60;
    }
    
    // Ensure it's not before doctor's start time
    if (adjustedHour < startHour || (adjustedHour === startHour && adjustedMinutes < startMinute)) {
      nextSlotTime = new Date(appointmentDate);
      nextSlotTime.setHours(startHour, startMinute, 0, 0);
    } else {
      nextSlotTime = new Date(appointmentDate);
      nextSlotTime.setHours(adjustedHour, adjustedMinutes, 0, 0);
    }
  } else {
    // For future dates, start from doctor's start time
    nextSlotTime = new Date(appointmentDate);
    nextSlotTime.setHours(startHour, startMinute, 0, 0);
  }
  
  // Check doctor's end time
  const doctorEndTime = new Date(appointmentDate);
  doctorEndTime.setHours(endHour, endMinute, 0, 0);
  
  if (nextSlotTime >= doctorEndTime) {
    throw new Error('No available slots for today. Please book for tomorrow.');
  }
  
  // Find the next available slot that doesn't conflict with existing appointments
  while (nextSlotTime < doctorEndTime) {
    const slotTimeString = `${nextSlotTime.getHours().toString().padStart(2, '0')}:${nextSlotTime.getMinutes().toString().padStart(2, '0')}`;
    
    // Check if this slot conflicts with existing appointments
    const hasConflict = existingAppointments.some(apt => {
      if (apt.status === 'cancelled') return false;
      
      // Extract start time from timeSlot (format: "HH:MM - HH:MM")
      const aptStartTime = apt.timeSlot ? apt.timeSlot.split(' - ')[0] : null;
      return aptStartTime === slotTimeString;
    });
    
    if (!hasConflict) {
      // Found available slot
      const endSlotTime = new Date(nextSlotTime.getTime() + slotDuration * 60 * 1000);
      return {
        startTime: slotTimeString,
        endTime: `${endSlotTime.getHours().toString().padStart(2, '0')}:${endSlotTime.getMinutes().toString().padStart(2, '0')}`,
        timeSlot: `${slotTimeString} - ${endSlotTime.getHours().toString().padStart(2, '0')}:${endSlotTime.getMinutes().toString().padStart(2, '0')}`
      };
    }
    
    // Move to next slot
    nextSlotTime = new Date(nextSlotTime.getTime() + slotDuration * 60 * 1000);
  }
  
  throw new Error('No available slots today. Please book for tomorrow.');
};

// Get available time slots for a doctor on a specific date
router.get('/available-slots/:doctorId/:date', verifyToken, async (req, res) => {
  try {
    const { doctorId, date } = req.params;
    
    // Get doctor data
    const doctorData = await Doctor.findById(doctorId);
    if (!doctorData) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    
    // Parse the date
    const appointmentDate = new Date(date);
    appointmentDate.setHours(0, 0, 0, 0);
    
    // Get existing appointments for this doctor on this date
    const existingAppointments = await Appointment.find({
      date: {
        $gte: appointmentDate,
        $lt: new Date(appointmentDate.getTime() + 24 * 60 * 60 * 1000)
      },
      doctor: doctorId,
      status: { $ne: 'cancelled' }
    });
    
    // Generate available time slots
    const slots = [];
    const currentTime = new Date();
    const isToday = appointmentDate.toDateString() === currentTime.toDateString();
    
    const startTime = doctorData.availabilityStart || '08:00';
    const endTime = doctorData.availabilityEnd || '18:00';
    const slotDuration = doctorData.slotDuration || 15;
    
    const [startHour, startMinute] = startTime.split(':').map(Number);
    const [endHour, endMinute] = endTime.split(':').map(Number);
    
    let slotTime = new Date(appointmentDate);
    
    if (isToday) {
      // For today, start from current time + 30 minutes buffer
      const bufferTime = new Date(currentTime.getTime() + 30 * 60 * 1000);
      const currentHour = bufferTime.getHours();
      const currentMinutes = bufferTime.getMinutes();
      
      // Round up to next slot interval
      const roundedMinutes = Math.ceil(currentMinutes / slotDuration) * slotDuration;
      let adjustedHour = currentHour;
      let adjustedMinutes = roundedMinutes;
      
      if (adjustedMinutes >= 60) {
        adjustedHour += Math.floor(adjustedMinutes / 60);
        adjustedMinutes = adjustedMinutes % 60;
      }
      
      // Ensure it's not before doctor's start time
      if (adjustedHour < startHour || (adjustedHour === startHour && adjustedMinutes < startMinute)) {
        slotTime.setHours(startHour, startMinute, 0, 0);
      } else {
        slotTime.setHours(adjustedHour, adjustedMinutes, 0, 0);
      }
    } else {
      // For future dates, start from doctor's start time
      slotTime.setHours(startHour, startMinute, 0, 0);
    }
    
    const doctorEndTime = new Date(appointmentDate);
    doctorEndTime.setHours(endHour, endMinute, 0, 0);
    
    while (slotTime < doctorEndTime) {
      const slotTimeString = `${slotTime.getHours().toString().padStart(2, '0')}:${slotTime.getMinutes().toString().padStart(2, '0')}`;
      
      // Check if this slot is already booked
      const bookedAppointment = existingAppointments.find(apt => {
        const aptStartTime = apt.timeSlot ? apt.timeSlot.split(' - ')[0] : null;
        return aptStartTime === slotTimeString && (apt.status === 'scheduled' || apt.status === 'waiting');
      });
      
      const endSlotTime = new Date(slotTime.getTime() + slotDuration * 60 * 1000);
      const timeSlotString = `${slotTimeString} - ${endSlotTime.getHours().toString().padStart(2, '0')}:${endSlotTime.getMinutes().toString().padStart(2, '0')}`;
      
      if (bookedAppointment) {
        // Show as booked but not available for selection
        slots.push({
          startTime: slotTimeString,
          endTime: `${endSlotTime.getHours().toString().padStart(2, '0')}:${endSlotTime.getMinutes().toString().padStart(2, '0')}`,
          timeSlot: timeSlotString,
          available: false,
          status: 'BOOKED',
          tokenNumber: bookedAppointment.tokenNumber
        });
      } else {
        // Available slot
        slots.push({
          startTime: slotTimeString,
          endTime: `${endSlotTime.getHours().toString().padStart(2, '0')}:${endSlotTime.getMinutes().toString().padStart(2, '0')}`,
          timeSlot: timeSlotString,
          available: true,
          status: 'AVAILABLE'
        });
      }
      
      // Move to next slot
      slotTime = new Date(slotTime.getTime() + slotDuration * 60 * 1000);
    }
    
    res.json({
      date: appointmentDate.toISOString().split('T')[0],
      doctor: {
        id: doctorData._id,
        name: doctorData.name,
        specialization: doctorData.specialization
      },
      availableSlots: slots,
      totalSlots: slots.length
    });
  } catch (error) {
    console.error('Error getting available slots:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create appointment (Patient only)
router.post('/', verifyToken, authorizeRole('patient'), async (req, res) => {
  let patientData = null;
  
  try {
    const { doctor, date, timeSlot, description } = req.body;
    
    console.log('Creating appointment with data:', { doctor, date, timeSlot, patient: req.user.userId });
    
    // Get patient data for email notification
    patientData = await Patient.findById(req.user.userId);
    if (!patientData) {
      throw new Error('Patient not found');
    }
    
    // Get doctor data for availability settings
    const doctorData = await Doctor.findById(doctor);
    if (!doctorData) {
      throw new Error('Doctor not found');
    }
    
    // Parse the date string to ensure proper format
    const appointmentDate = new Date(date);
    appointmentDate.setHours(0, 0, 0, 0);
    
    // Get all appointments for this doctor on this date
    const existingAppointments = await Appointment.find({ 
      date: {
        $gte: appointmentDate,
        $lt: new Date(appointmentDate.getTime() + 24 * 60 * 60 * 1000)
      },
      doctor 
    }).sort({ tokenNumber: -1 });
    
    // Generate unique token number
    let tokenNumber;
    let maxToken = 0;
    
    if (existingAppointments.length > 0) {
      // Extract the highest token number (handle both T001 and plain number formats)
      existingAppointments.forEach(apt => {
        const numStr = apt.tokenNumber.toString().replace(/[^0-9]/g, '');
        const num = parseInt(numStr) || 0;
        if (num > maxToken) maxToken = num;
      });
    }
    
    tokenNumber = String(maxToken + 1);
    
    // Calculate queue position (only count scheduled/waiting appointments)
    const activeAppointments = existingAppointments.filter(
      apt => apt.status === 'scheduled' || apt.status === 'waiting'
    );
    const queuePosition = activeAppointments.length + 1;
    
    // Estimate wait time (15 minutes per patient)
    const estimatedWaitTime = queuePosition * (doctorData.slotDuration || 15);
    
    // Use the time slot provided by the frontend
    const selectedTimeSlot = timeSlot || '08:00-08:15'; // Default fallback if timeSlot not provided

    const appointment = new Appointment({
      patient: req.user.userId,
      doctor,
      tokenNumber,
      date: appointmentDate,
      timeSlot: selectedTimeSlot,
      description,
      queuePosition,
      estimatedWaitTime
    });

    await appointment.save();
    await appointment.populate('doctor', 'name specialization');

    console.log('Appointment created successfully:', appointment._id, 'Token:', tokenNumber, 'Time Slot:', appointment.timeSlot);

    // Send booking success email and log result
    try {
      const emailResult = await notificationService.sendBookingSuccessEmail(appointment, patientData);
      if (emailResult && emailResult.success) {
        console.log('✅ Booking success email sent to:', patientData.email);
      } else {
        console.error('⚠️ Booking success email NOT sent to:', patientData.email, 'error:', emailResult && emailResult.error);
      }
    } catch (emailError) {
      console.error('⚠️ Exception while sending booking success email:', emailError.message);
    }

    res.status(201).json({
      message: 'Appointment booked successfully',
      appointment
    });
  } catch (error) {
    console.error('Error creating appointment:', error);
    console.error('Error stack:', error.stack);
    
    // Send booking failure email if patient data is available
    if (patientData) {
      try {
        const reason = error.code === 11000 
          ? 'Token number conflict - please try again' 
          : error.message || 'An unexpected error occurred';
        
        await notificationService.sendBookingFailureEmail(
          patientData.email, 
          patientData.name,
          reason
        );
        console.log('✅ Booking failure email sent to:', patientData.email);
      } catch (emailError) {
        console.error('⚠️ Failed to send booking failure email:', emailError.message);
      }
    }
    
    // Handle duplicate key error specifically
    if (error.code === 11000) {
      return res.status(409).json({ 
        message: 'Token number conflict. Please try again.',
        error: 'Duplicate token number'
      });
    }
    
    res.status(500).json({ message: 'Failed to book appointment', error: error.message });
  }
});

// Get appointments by patient
router.get('/my-appointments', verifyToken, authorizeRole('patient'), async (req, res) => {
  try {
    const appointments = await Appointment.find({ patient: req.user.userId })
      .populate('doctor', 'name specialization')
      .sort({ date: -1 });
    
    res.json(appointments || []);
  } catch (error) {
    console.error('Error in /my-appointments:', error);
    res.status(500).json({ message: 'Failed to fetch appointments', error: error.message });
  }
});

// Get appointments by doctor
router.get('/doctor-queue', verifyToken, authorizeRole('doctor'), async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const appointments = await Appointment.find({
      doctor: req.user.userId,
      date: { $gte: today }
    })
      .populate('patient', 'name age gender phone')
      .sort({ queuePosition: 1 });
    
    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ========== ADMIN-ONLY ROUTES (MUST BE BEFORE WILDCARD ROUTES) ==========

// Test route to verify server loaded new code
router.get('/test-manual-skip', (req, res) => {
  console.log('🧪 TEST ROUTE HIT - Server has new code!');
  res.json({ message: 'Test route working - server has latest code', timestamp: new Date() });
});

// Manual skip token (Admin only)
router.put('/manual-skip', verifyToken, authorizeRole('admin'), async (req, res) => {
  try {
    console.log('🎯 Manual skip route hit!');
    console.log('📦 Request body:', req.body);
    
    const { tokenNumber, reason } = req.body;

    if (!tokenNumber || !reason) {
      return res.status(400).json({ 
        success: false,
        message: 'Token number and reason are required' 
      });
    }

    // Find today's appointment with this token number
    const today = new Date();
    const startOfDay = new Date(today.setHours(0, 0, 0, 0));
    const endOfDay = new Date(today.setHours(23, 59, 59, 999));

    console.log('📅 Date range:', { startOfDay, endOfDay });
    console.log('🔍 Searching for token:', tokenNumber);

    // First, let's see all appointments
    const allAppointments = await Appointment.find({}).populate('patient', 'name').populate('doctor', 'name');
    console.log('📊 Total appointments in DB:', allAppointments.length);
    
    const todayAppointments = await Appointment.find({
      date: { $gte: startOfDay, $lte: endOfDay }
    }).populate('patient', 'name').populate('doctor', 'name');
    console.log('📅 Today\'s appointments:', todayAppointments.length);
    todayAppointments.forEach(apt => {
      console.log(`  - Token ${apt.tokenNumber}: ${apt.patient?.name} with ${apt.doctor?.name}, Status: ${apt.status}, Date: ${apt.date}`);
    });

    const appointment = await Appointment.findOne({
      tokenNumber: String(tokenNumber),
      date: { $gte: startOfDay, $lte: endOfDay },
      status: { $in: ['scheduled', 'waiting'] }
    })
      .populate('patient', 'name phone email')
      .populate('doctor', 'name');

    console.log('🎯 Found appointment:', appointment ? 'YES' : 'NO');

    if (!appointment) {
      return res.status(404).json({ 
        success: false,
        message: `No active appointment found with token number ${tokenNumber} for today` 
      });
    }

    // Update appointment with skip information
    appointment.skippedReason = reason;
    appointment.locationCheckResult = 'too_far';
    appointment.status = 'cancelled';
    await appointment.save();

    console.log(`⏭️ Token ${tokenNumber} manually skipped by admin. Reason: ${reason}`);

    // Send notification to patient
    if (appointment.patient) {
      try {
        await notificationService.sendSMS(
          appointment.patient.phone,
          `Your appointment (Token #${tokenNumber}) with Dr. ${appointment.doctor?.name} has been cancelled. Reason: ${reason}. Please contact the hospital for rescheduling.`
        );

        if (appointment.patient.email) {
          await notificationService.sendEmail(
            appointment.patient.email,
            'Appointment Cancelled',
            `<p>Dear ${appointment.patient.name},</p>
             <p>Your appointment has been cancelled:</p>
             <ul>
               <li><strong>Token Number:</strong> ${tokenNumber}</li>
               <li><strong>Doctor:</strong> Dr. ${appointment.doctor?.name}</li>
               <li><strong>Date:</strong> ${new Date(appointment.date).toLocaleDateString()}</li>
               <li><strong>Time:</strong> ${appointment.timeSlot}</li>
               <li><strong>Reason:</strong> ${reason}</li>
             </ul>
             <p>Please contact the hospital to reschedule your appointment.</p>`
          );
        }

        console.log(`📤 Notification sent to patient ${appointment.patient.name}`);
      } catch (notifError) {
        console.error('⚠️ Failed to send notification:', notifError);
      }
    }

    // Emit socket event to update admin dashboard
    const io = req.app.get('io');
    if (io) {
      io.emit('appointment-skipped', {
        tokenNumber,
        appointmentId: appointment._id,
        reason
      });
    }

    res.json({ 
      success: true,
      message: `Token ${tokenNumber} skipped successfully`,
      appointment 
    });
  } catch (error) {
    console.error('❌ Error manually skipping token:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while skipping token', 
      error: error.message 
    });
  }
});

// Manual skip multiple tokens (Admin only)
router.put('/manual-skip-multiple', verifyToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { tokenNumbers, reason } = req.body;

    if (!tokenNumbers || !Array.isArray(tokenNumbers) || tokenNumbers.length === 0 || !reason) {
      return res.status(400).json({ 
        success: false,
        message: 'Token numbers array and reason are required' 
      });
    }

    // Find today's appointments with these token numbers
    const today = new Date();
    const startOfDay = new Date(today.setHours(0, 0, 0, 0));
    const endOfDay = new Date(today.setHours(23, 59, 59, 999));

    const appointments = await Appointment.find({
      tokenNumber: { $in: tokenNumbers.map(String) },
      date: { $gte: startOfDay, $lte: endOfDay },
      status: { $in: ['scheduled', 'waiting'] }
    })
      .populate('patient', 'name phone email')
      .populate('doctor', 'name');

    if (appointments.length === 0) {
      return res.status(404).json({ 
        success: false,
        message: 'No active appointments found for the selected tokens' 
      });
    }

    const skippedTokens = [];
    const io = req.app.get('io');

    // Process each appointment
    for (const appointment of appointments) {
      appointment.skippedReason = reason;
      appointment.locationCheckResult = 'too_far';
      appointment.status = 'cancelled';
      await appointment.save();

      console.log(`⏭️ Token ${appointment.tokenNumber} manually skipped by admin. Reason: ${reason}`);
      skippedTokens.push(appointment.tokenNumber);

      // Send notification to patient
      if (appointment.patient) {
        try {
          await notificationService.sendSMS(
            appointment.patient.phone,
            `Your appointment (Token #${appointment.tokenNumber}) with Dr. ${appointment.doctor?.name} has been cancelled. Reason: ${reason}. Please contact the hospital for rescheduling.`
          );

          if (appointment.patient.email) {
            await notificationService.sendEmail(
              appointment.patient.email,
              'Appointment Cancelled',
              `<p>Dear ${appointment.patient.name},</p>
               <p>Your appointment has been cancelled:</p>
               <ul>
                 <li><strong>Token Number:</strong> ${appointment.tokenNumber}</li>
                 <li><strong>Doctor:</strong> Dr. ${appointment.doctor?.name}</li>
                 <li><strong>Date:</strong> ${new Date(appointment.date).toLocaleDateString()}</li>
                 <li><strong>Time:</strong> ${appointment.timeSlot}</li>
                 <li><strong>Reason:</strong> ${reason}</li>
               </ul>
               <p>Please contact the hospital to reschedule your appointment.</p>`
            );
          }

          console.log(`📤 Notification sent to patient ${appointment.patient.name}`);
        } catch (notifError) {
          console.error('⚠️ Failed to send notification:', notifError);
        }
      }

      // Emit socket event for each appointment
      if (io) {
        io.emit('appointment-skipped', {
          tokenNumber: appointment.tokenNumber,
          appointmentId: appointment._id,
          reason
        });
      }
    }

    res.json({ 
      success: true,
      message: `${skippedTokens.length} tokens skipped successfully`,
      skippedTokens,
      count: skippedTokens.length
    });
  } catch (error) {
    console.error('❌ Error manually skipping multiple tokens:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while skipping tokens', 
      error: error.message 
    });
  }
});

// Reallocate token for skipped appointment (Admin only)
router.put('/reallocate-token/:appointmentId', verifyToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { appointmentId } = req.params;

    // Find the skipped appointment
    const skippedAppointment = await Appointment.findById(appointmentId)
      .populate('patient', 'name phone email')
      .populate('doctor', 'name specialization');

    if (!skippedAppointment) {
      return res.status(404).json({ 
        success: false,
        message: 'Appointment not found' 
      });
    }

    if (!skippedAppointment.skippedReason && skippedAppointment.status !== 'cancelled') {
      return res.status(400).json({ 
        success: false,
        message: 'This appointment was not skipped' 
      });
    }

    // Get today's date
    const today = new Date();
    const appointmentDate = new Date(today.setHours(0, 0, 0, 0));

    // Find the highest token number for this doctor today
    const highestTokenAppointment = await Appointment.findOne({
      doctor: skippedAppointment.doctor._id,
      date: appointmentDate
    }).sort({ tokenNumber: -1 });

    const newTokenNumber = highestTokenAppointment 
      ? String(parseInt(highestTokenAppointment.tokenNumber) + 1)
      : '1';

    // Calculate new time slot
    const timeSlot = calculateTimeSlot(parseInt(newTokenNumber));

    // Create new appointment
    const newAppointment = new Appointment({
      patient: skippedAppointment.patient._id,
      doctor: skippedAppointment.doctor._id,
      tokenNumber: newTokenNumber,
      date: appointmentDate,
      timeSlot: timeSlot,
      description: `Reallocated from token #${skippedAppointment.tokenNumber} - ${skippedAppointment.skippedReason}`,
      status: 'scheduled',
      queuePosition: parseInt(newTokenNumber)
    });

    await newAppointment.save();

    console.log(`🔄 Token reallocated: Old #${skippedAppointment.tokenNumber} → New #${newTokenNumber} for patient ${skippedAppointment.patient.name}`);

    // Send notification to patient
    if (skippedAppointment.patient) {
      try {
        await notificationService.sendSMS(
          skippedAppointment.patient.phone,
          `Good news! Your appointment has been rescheduled. New Token: #${newTokenNumber}, Time: ${timeSlot}, Doctor: Dr. ${skippedAppointment.doctor.name}. Please arrive on time.`
        );

        if (skippedAppointment.patient.email) {
          await notificationService.sendEmail(
            skippedAppointment.patient.email,
            'Appointment Rescheduled - New Token Allocated',
            `<p>Dear ${skippedAppointment.patient.name},</p>
             <p>Great news! Your appointment has been rescheduled with a new token:</p>
             <ul>
               <li><strong>New Token Number:</strong> ${newTokenNumber}</li>
               <li><strong>Doctor:</strong> Dr. ${skippedAppointment.doctor.name}</li>
               <li><strong>Specialization:</strong> ${skippedAppointment.doctor.specialization}</li>
               <li><strong>Date:</strong> ${appointmentDate.toLocaleDateString()}</li>
               <li><strong>Time Slot:</strong> ${timeSlot}</li>
             </ul>
             <p><strong>Previous Token:</strong> #${skippedAppointment.tokenNumber} (Skipped: ${skippedAppointment.skippedReason})</p>
             <p>Please arrive at the hospital on time for your appointment.</p>`
          );
        }

        console.log(`📤 Reallocation notification sent to patient ${skippedAppointment.patient.name}`);
      } catch (notifError) {
        console.error('⚠️ Failed to send reallocation notification:', notifError);
      }
    }

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.emit('token-reallocated', {
        oldTokenNumber: skippedAppointment.tokenNumber,
        newTokenNumber,
        patientId: skippedAppointment.patient._id,
        appointmentId: newAppointment._id
      });
    }

    res.json({ 
      success: true,
      message: 'Token reallocated successfully',
      newTokenNumber,
      timeSlot,
      appointment: newAppointment
    });
  } catch (error) {
    console.error('❌ Error reallocating token:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while reallocating token', 
      error: error.message 
    });
  }
});

// ========== DOCTOR-ONLY ROUTES (WILDCARD ROUTES AFTER SPECIFIC ROUTES) ==========

// Update appointment status (Doctor only)
router.patch('/:id/status', verifyToken, authorizeRole('doctor'), async (req, res) => {
  try {
    const { status } = req.body;
    
    // Get the appointment with old status
    const appointment = await Appointment.findOne({
      _id: req.params.id,
      doctor: req.user.userId
    })
      .populate('patient', 'name age gender phone')
      .populate('doctor', 'name email');

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    const oldStatus = appointment.status;
    appointment.status = status;
    await appointment.save();

    // Handle queue updates and notifications
    const io = req.app.get('io');
    await queueService.handleAppointmentStatusChange(appointment, oldStatus, status, io);

    console.log(`✅ Appointment ${appointment.tokenNumber} status updated: ${oldStatus} → ${status}`);

    res.json(appointment);
  } catch (error) {
    console.error('Error updating appointment status:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update appointment (Doctor only) - for status, queuePosition, etc.
router.put('/:id', verifyToken, authorizeRole('doctor'), async (req, res) => {
  try {
    const updates = req.body;
    const isCompleting = updates.status === 'completed';
    
    const appointment = await Appointment.findOneAndUpdate(
      { _id: req.params.id, doctor: req.user.userId },
      updates,
      { new: true }
    ).populate('patient', 'name age gender phone email')
     .populate('doctor', 'name specialization');

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    // If appointment is being completed, send notifications and prescription email
    if (isCompleting) {
      try {
        // 1. Send notification to all admins
        const admins = await Admin.find({});
        for (const admin of admins) {
          if (admin.email) {
            const adminEmailHtml = `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #2563eb;">✅ Appointment Completed</h2>
                <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
                  <p><strong>Patient:</strong> ${appointment.patient?.name}</p>
                  <p><strong>Doctor:</strong> Dr. ${appointment.doctor?.name}</p>
                  <p><strong>Specialization:</strong> ${appointment.doctor?.specialization}</p>
                  <p><strong>Token Number:</strong> #${appointment.tokenNumber}</p>
                  <p><strong>Date:</strong> ${new Date(appointment.date).toLocaleDateString()}</p>
                  <p><strong>Time Slot:</strong> ${appointment.timeSlot}</p>
                  <p><strong>Status:</strong> <span style="color: #16a34a; font-weight: bold;">Completed</span></p>
                </div>
                <p style="color: #6b7280; font-size: 14px;">This is an automated notification from Smart Queue Management System.</p>
              </div>
            `;
            await notificationService.sendEmail(
              admin.email,
              '✅ Appointment Completed - Smart Queue',
              adminEmailHtml,
              { type: 'appointment_completed', appointmentId: appointment._id, adminId: admin._id }
            );
          }
        }

        // 2. Check if prescription exists and send to patient email
        console.log(`🔍 Checking for prescription for appointment ${appointment._id}`);
        const prescription = await Prescription.findOne({ appointment: appointment._id })
          .populate('patient', 'name email age gender phone')
          .populate('doctor', 'name specialization contact');

        console.log(`📋 Prescription found:`, prescription ? 'Yes' : 'No');
        console.log(`📧 Patient email:`, appointment.patient?.email);

        if (prescription && appointment.patient?.email) {
          console.log(`📤 Preparing to send prescription email to ${appointment.patient.email}`);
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
                    <p style="margin: 5px 0;"><strong>Name:</strong> ${prescription.patient?.name}</p>
                    <p style="margin: 5px 0;"><strong>Age:</strong> ${prescription.patient?.age} years</p>
                    <p style="margin: 5px 0;"><strong>Gender:</strong> ${prescription.patient?.gender}</p>
                    <p style="margin: 5px 0;"><strong>Phone:</strong> ${prescription.patient?.phone}</p>
                  </div>
                  
                  <div style="border: 1px solid #e5e7eb; padding: 15px; border-radius: 8px; background: #f9fafb;">
                    <h3 style="margin: 0 0 10px 0; font-size: 14px; color: #6b7280; text-transform: uppercase;">Doctor Information</h3>
                    <p style="margin: 5px 0;"><strong>Dr. ${prescription.doctor?.name}</strong></p>
                    <p style="margin: 5px 0;">${prescription.doctor?.specialization}</p>
                    <p style="margin: 5px 0;"><strong>Contact:</strong> ${prescription.doctor?.contact?.phone || 'N/A'}</p>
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
                    <p style="margin: 5px 0;"><strong>Dr. ${prescription.doctor?.name}</strong></p>
                    <p style="margin: 5px 0;">${prescription.doctor?.specialization}</p>
                  </div>
                </div>

                <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center; color: #9ca3af; font-size: 12px;">
                  <p style="margin: 5px 0;">This is a computer-generated prescription. Signature may be verified electronically.</p>
                  <p style="margin: 5px 0;">For any queries, please contact the hospital.</p>
                </div>
              </div>
            </div>
          `;

          const emailResult = await notificationService.sendEmail(
            appointment.patient.email,
            `💊 Your Prescription - ${prescription.prescriptionNumber}`,
            prescriptionEmailHtml,
            { type: 'prescription', prescriptionId: prescription._id, patientId: appointment.patient._id }
          );

          if (emailResult && emailResult.success) {
            console.log(`✅ Prescription email sent successfully to ${appointment.patient.email}`);
          } else {
            console.error(`❌ Failed to send prescription email to ${appointment.patient.email}:`, emailResult?.error);
          }
        } else {
          if (!prescription) {
            console.log(`⚠️ No prescription found for appointment ${appointment._id} - skipping prescription email`);
          }
          if (!appointment.patient?.email) {
            console.log(`⚠️ Patient email not available - skipping prescription email`);
          }
        }

        console.log(`✅ Completion notifications sent for appointment ${appointment._id}`);
      } catch (notificationError) {
        console.error('⚠️ Error sending notifications:', notificationError);
        // Don't fail the request if notifications fail
      }
    }

    res.json(appointment);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get queue status for a doctor on a specific date
router.get('/queue-status/:doctorId/:date', verifyToken, async (req, res) => {
  try {
    const { doctorId, date } = req.params;
    const appointmentDate = new Date(date);

    const queueStatus = await queueService.getQueueStatus(doctorId, appointmentDate);

    res.json({
      success: true,
      ...queueStatus
    });
  } catch (error) {
    console.error('Error getting queue status:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update appointment status (Patient only) - for completing or canceling
router.patch('/:id/patient-status', verifyToken, authorizeRole('patient'), async (req, res) => {
  try {
    const { status } = req.body;
    
    console.log(`📝 Patient updating appointment ${req.params.id} to status: ${status}`);
    console.log(`👤 Patient ID: ${req.user.userId}`);
    
    // Patients can only set status to 'completed' or 'cancelled'
    if (!['completed', 'cancelled'].includes(status)) {
      console.log('❌ Invalid status:', status);
      return res.status(400).json({ message: 'Invalid status. Patients can only complete or cancel appointments.' });
    }
    
    // Get the appointment
    const appointment = await Appointment.findOne({
      _id: req.params.id,
      patient: req.user.userId
    })
      .populate('patient', 'name age gender phone email')
      .populate('doctor', 'name email');

    if (!appointment) {
      console.log('❌ Appointment not found for patient:', req.user.userId);
      return res.status(404).json({ message: 'Appointment not found or you do not have permission to modify it.' });
    }

    const oldStatus = appointment.status;
    appointment.status = status;
    await appointment.save();

    console.log(`✅ Appointment ${appointment.tokenNumber} status updated by patient: ${oldStatus} → ${status}`);

    // Handle queue updates and notifications
    const io = req.app.get('io');
    if (io && queueService.handleAppointmentStatusChange) {
      await queueService.handleAppointmentStatusChange(appointment, oldStatus, status, io);
    }

    res.json({ 
      success: true,
      message: `Appointment ${status} successfully`,
      appointment 
    });
  } catch (error) {
    console.error('❌ Error updating appointment status:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ message: 'Server error while updating appointment', error: error.message });
  }
});

// Get all appointments (Admin only)
router.get('/all', verifyToken, authorizeRole('admin'), async (req, res) => {
  try {
    const appointments = await Appointment.find()
      .populate('patient', 'name email phone')
      .populate('doctor', 'name specialization')
      .sort({ date: -1 });
    
    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
