const cron = require('node-cron');
const Appointment = require('../models/Appointment');
const locationService = require('../services/locationService');

/**
 * Location-Based Token Skip Job
 * Checks patient location 30 minutes before appointment time
 * If patient is not within 600m of hospital, token is automatically skipped
 */

class LocationCheckJob {
  constructor() {
    this.isRunning = false;
    this.lastRun = null;
    this.tokensSkipped = 0;
    this.jobSchedule = '*/5 * * * *'; // Run every 5 minutes
    this.checkWindowMinutes = parseInt(process.env.LOCATION_CHECK_WINDOW) || 30; // Check 30 minutes before
    this.requiredDistance = parseInt(process.env.LOCATION_CHECK_DISTANCE) || 600; // 600 meters
  }

  /**
   * Start the cron job
   */
  start() {
    console.log('📍 Starting Location-Based Token Skip Job...');
    console.log(`⏰ Schedule: ${this.jobSchedule} (Every 5 minutes)`);
    console.log(`📏 Required distance: ${this.requiredDistance}m within ${this.checkWindowMinutes} min before appointment`);

    // Schedule the job to run every 5 minutes
    this.job = cron.schedule(this.jobSchedule, async () => {
      await this.checkLocations();
    });

    console.log('✅ Location Check Job started successfully');
  }

  /**
   * Stop the cron job
   */
  stop() {
    if (this.job) {
      this.job.stop();
      console.log('🛑 Location Check Job stopped');
    }
  }

  /**
   * Parse time slot to get start time
   */
  parseTimeSlot(timeSlot) {
    // Format: "08:00 - 08:15" or "08:00"
    const match = timeSlot.match(/^(\d{2}):(\d{2})/);
    if (match) {
      return {
        hours: parseInt(match[1]),
        minutes: parseInt(match[2])
      };
    }
    return null;
  }

  /**
   * Check if appointment is due for location check
   */
  shouldCheckLocation(appointment, now) {
    // Parse the time slot
    const timeInfo = this.parseTimeSlot(appointment.timeSlot);
    if (!timeInfo) {
      return false;
    }

    // Create appointment datetime
    const appointmentDate = new Date(appointment.date);
    appointmentDate.setHours(timeInfo.hours, timeInfo.minutes, 0, 0);

    // Calculate check time (30 minutes before appointment)
    const checkTime = new Date(appointmentDate.getTime() - this.checkWindowMinutes * 60 * 1000);
    const checkTimeEnd = new Date(appointmentDate.getTime() - (this.checkWindowMinutes - 5) * 60 * 1000);

    // Check if current time is within check window
    return now >= checkTime && now <= checkTimeEnd;
  }

  /**
   * Check patient locations and skip tokens if necessary
   */
  async checkLocations() {
    if (this.isRunning) {
      console.log('⚠️ Location check already running, skipping...');
      return;
    }

    this.isRunning = true;
    this.lastRun = new Date();
    let skippedCount = 0;

    try {
      const now = new Date();
      console.log('📍 Checking patient locations for token skip...');

      // Get today's appointments that are scheduled
      const startOfDay = new Date(now);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(now);
      endOfDay.setHours(23, 59, 59, 999);

      const appointments = await Appointment.find({
        date: {
          $gte: startOfDay,
          $lte: endOfDay
        },
        status: 'scheduled',
        locationChecked: { $ne: true } // Not already checked
      })
        .populate('patient', 'name phone')
        .populate('doctor', 'name specialization');

      console.log(`📋 Found ${appointments.length} scheduled appointments to check`);

      for (const appointment of appointments) {
        try {
          // Check if this appointment is due for location check
          if (!this.shouldCheckLocation(appointment, now)) {
            continue;
          }

          console.log(`🔍 Checking location for Token ${appointment.tokenNumber} (${appointment.patient.name})`);
          console.log(`   Appointment time: ${appointment.timeSlot}`);

          // Get patient's current location
          const patientLocation = locationService.getPatientLocation(appointment.patient._id.toString());

          if (!patientLocation) {
            console.log(`⚠️ No location data available for ${appointment.patient.name}`);
            console.log(`   Skipping Token ${appointment.tokenNumber} - location not shared`);
            
            // Skip the appointment
            appointment.status = 'cancelled';
            appointment.locationChecked = true;
            appointment.locationCheckResult = 'no_location_data';
            appointment.skippedReason = 'Location not shared 30 minutes before appointment';
            await appointment.save();
            
            skippedCount++;
            this.tokensSkipped++;
            continue;
          }

          // Calculate distance from hospital
          const distance = locationService.calculateDistance(
            locationService.HOSPITAL_LOCATION.lat,
            locationService.HOSPITAL_LOCATION.lng,
            patientLocation.latitude,
            patientLocation.longitude
          );

          console.log(`📏 Distance from hospital: ${Math.round(distance)}m`);

          if (distance > this.requiredDistance) {
            console.log(`❌ Patient too far! Skipping Token ${appointment.tokenNumber}`);
            console.log(`   Required: ${this.requiredDistance}m, Actual: ${Math.round(distance)}m`);
            
            // Skip the appointment
            appointment.status = 'cancelled';
            appointment.locationChecked = true;
            appointment.locationCheckResult = 'too_far';
            appointment.locationCheckDistance = Math.round(distance);
            appointment.skippedReason = `Not within ${this.requiredDistance}m of hospital (was ${Math.round(distance)}m away)`;
            await appointment.save();
            
            skippedCount++;
            this.tokensSkipped++;

            // TODO: Send notification to patient about skipped token
          } else {
            console.log(`✅ Patient within range! Token ${appointment.tokenNumber} confirmed`);
            console.log(`   Distance: ${Math.round(distance)}m (within ${this.requiredDistance}m)`);
            
            // Mark as checked but don't skip
            appointment.locationChecked = true;
            appointment.locationCheckResult = 'within_range';
            appointment.locationCheckDistance = Math.round(distance);
            await appointment.save();
          }

        } catch (error) {
          console.error(`❌ Error checking location for appointment ${appointment._id}:`, error.message);
        }
      }

      console.log(`✅ Location check completed: ${skippedCount} tokens skipped`);
      console.log(`📊 Total tokens skipped by location: ${this.tokensSkipped}`);

    } catch (error) {
      console.error('❌ Error in location check job:', error);
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Run the job manually (for testing)
   */
  async runNow() {
    console.log('🧪 Running location check job manually...');
    await this.checkLocations();
  }

  /**
   * Get job status
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      lastRun: this.lastRun,
      tokensSkipped: this.tokensSkipped,
      checkWindowMinutes: this.checkWindowMinutes,
      requiredDistance: this.requiredDistance,
      schedule: this.jobSchedule,
      active: this.job ? true : false
    };
  }
}

// Create singleton instance
const locationCheckJob = new LocationCheckJob();

module.exports = locationCheckJob;
