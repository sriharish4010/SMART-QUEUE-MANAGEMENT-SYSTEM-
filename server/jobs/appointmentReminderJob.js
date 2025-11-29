const cron = require('node-cron');
const Appointment = require('../models/Appointment');
const notificationService = require('../services/notificationService');

/**
 * Appointment Reminder Cron Job
 * Runs every hour to check for appointments happening in the next 24 hours
 * and sends reminder notifications (SMS + Email) to patients
 */

class AppointmentReminderJob {
  constructor() {
    this.isRunning = false;
    this.lastRun = null;
    this.remindersSent = 0;
    this.thirtyMinReminders = 0;
    this.jobSchedule = '*/10 * * * *'; // Run every 10 minutes to catch 30-min window
  }

  /**
   * Start the cron job
   */
  start() {
    console.log('📅 Starting Appointment Reminder Cron Job...');
    console.log(`⏰ Schedule: ${this.jobSchedule} (Every 10 minutes)`);

    // Schedule the job to run every 10 minutes
    this.job = cron.schedule(this.jobSchedule, async () => {
      await this.sendReminders();
    });

    console.log('✅ Appointment Reminder Job started successfully');
  }

  /**
   * Stop the cron job
   */
  stop() {
    if (this.job) {
      this.job.stop();
      console.log('🛑 Appointment Reminder Job stopped');
    }
  }

  /**
   * Send reminders for upcoming appointments
   */
  async sendReminders() {
    if (this.isRunning) {
      console.log('⚠️ Reminder job already running, skipping...');
      return;
    }

    this.isRunning = true;
    this.lastRun = new Date();
    let sentCount = 0;
    let thirtyMinCount = 0;

    try {
      console.log('🔔 Checking for upcoming appointments...');

      const now = new Date();

      // === 30-MINUTE REMINDERS (ENHANCED WITH EMAIL) ===
      // Calculate time window: 25-35 minutes from now
      const thirtyMinStart = new Date(now.getTime() + 25 * 60 * 1000); // 25 minutes
      const thirtyMinEnd = new Date(now.getTime() + 35 * 60 * 1000); // 35 minutes

      // Find appointments in the 30-minute window
      const thirtyMinAppointments = await Appointment.find({
        date: {
          $gte: thirtyMinStart,
          $lte: thirtyMinEnd
        },
        status: 'scheduled',
        thirtyMinReminderSent: { $ne: true }
      })
        .populate('patient', 'name email phone')
        .populate('doctor', 'name email specialization');

      console.log(`📋 Found ${thirtyMinAppointments.length} appointments needing 30-min reminders`);

      // Send 30-minute reminders (SMS + Email)
      for (const appointment of thirtyMinAppointments) {
        try {
          console.log(`📤 Sending 30-min reminder for appointment ${appointment.tokenNumber}...`);

          // Send SMS
          const smsMessage = `⏰ URGENT REMINDER: Your appointment starts in 30 minutes!\n\nDoctor: Dr. ${appointment.doctor.name} (${appointment.doctor.specialization})\nTime: ${appointment.timeSlot}\nToken: #${appointment.tokenNumber}\n\nPlease arrive now to avoid delays!\n\n- Smart Queue Management`;
          
          const smsResult = await notificationService.sendSMS(appointment.patient.phone, smsMessage);

          // Send Email
          const emailHtml = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 28px;">⏰ URGENT REMINDER</h1>
                <p style="color: white; margin: 10px 0 0 0; font-size: 18px; font-weight: bold;">Your appointment starts in 30 minutes!</p>
              </div>
              
              <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                <p style="font-size: 18px; color: #374151; margin-bottom: 20px;">Dear <strong>${appointment.patient.name}</strong>,</p>
                
                <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 20px; margin: 20px 0; border-radius: 5px;">
                  <p style="margin: 0; color: #92400e; font-size: 16px; font-weight: bold;">
                    ⚠️ Your appointment is starting soon. Please arrive at the hospital now!
                  </p>
                </div>
                
                <div style="background: #EFF6FF; border-left: 4px solid #3B82F6; padding: 20px; margin: 20px 0; border-radius: 5px;">
                  <table style="width: 100%; font-size: 15px; color: #1F2937;">
                    <tr>
                      <td style="padding: 8px 0;"><strong>🎫 Token Number:</strong></td>
                      <td style="padding: 8px 0; font-size: 24px; font-weight: bold; color: #3B82F6;">#${appointment.tokenNumber}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0;"><strong>👨‍⚕️ Doctor:</strong></td>
                      <td style="padding: 8px 0;">Dr. ${appointment.doctor.name}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0;"><strong>🏥 Specialization:</strong></td>
                      <td style="padding: 8px 0;">${appointment.doctor.specialization}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0;"><strong>📅 Date:</strong></td>
                      <td style="padding: 8px 0;">${new Date(appointment.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0;"><strong>🕒 Time:</strong></td>
                      <td style="padding: 8px 0; font-weight: bold; color: #f59e0b;">${appointment.timeSlot}</td>
                    </tr>
                  </table>
                </div>
                
                <div style="background: #fee2e2; border: 1px solid #ef4444; padding: 15px; border-radius: 5px; margin: 20px 0;">
                  <p style="margin: 0; color: #991b1b; font-size: 14px;">
                    🚨 <strong>Important:</strong> Please arrive at the hospital immediately. Late arrivals may result in token cancellation or extended waiting times.
                  </p>
                </div>
                
                <p style="font-size: 14px; color: #6B7280; margin-top: 30px; text-align: center;">
                  We look forward to serving you!
                </p>
              </div>
              
              <div style="text-align: center; margin-top: 20px; color: #9CA3AF; font-size: 12px;">
                <p>Smart Queue Management System</p>
                <p>This is an automated reminder. Please do not reply.</p>
              </div>
            </div>
          `;

          const emailResult = await notificationService.sendEmail(
            appointment.patient.email,
            `⏰ URGENT: Your Appointment Starts in 30 Minutes - Token #${appointment.tokenNumber}`,
            emailHtml,
            { 
              type: 'thirty_min_reminder', 
              appointmentId: appointment._id, 
              patientId: appointment.patient._id 
            }
          );

          // Mark 30-min reminder as sent
          appointment.thirtyMinReminderSent = true;
          appointment.thirtyMinReminderSentAt = new Date();
          await appointment.save();

          thirtyMinCount++;

          console.log(`✅ 30-min reminder sent to ${appointment.patient.name} (Token: ${appointment.tokenNumber})`);
          console.log(`   📱 SMS: ${smsResult.success ? 'Sent' : 'Failed'}${smsResult.demo ? ' (Demo)' : ''}`);
          console.log(`   📧 Email: ${emailResult.success ? 'Sent' : 'Failed'}${emailResult.demo ? ' (Demo)' : ''}`);

        } catch (error) {
          console.error(`❌ Error sending 30-min reminder for appointment ${appointment._id}:`, error.message);
        }
      }

      this.thirtyMinReminders += thirtyMinCount;

      // === 24-HOUR REMINDERS (EXISTING) ===
      // Calculate time window: 23-25 hours from now
      const reminderStart = new Date(now.getTime() + 23 * 60 * 60 * 1000); // 23 hours
      const reminderEnd = new Date(now.getTime() + 25 * 60 * 60 * 1000); // 25 hours

      // Find appointments that:
      // 1. Are scheduled between 23-25 hours from now
      // 2. Are in 'scheduled' status
      // 3. Haven't received a reminder yet
      const appointments = await Appointment.find({
        date: {
          $gte: reminderStart,
          $lte: reminderEnd
        },
        status: 'scheduled',
        reminderSent: { $ne: true }
      })
        .populate('patient', 'name email phone')
        .populate('doctor', 'name email specialization');

      console.log(`📋 Found ${appointments.length} appointments needing 24-hour reminders`);

      // Send reminders for each appointment
      for (const appointment of appointments) {
        try {
          console.log(`📤 Sending 24-hour reminder for appointment ${appointment.tokenNumber}...`);

          // Send SMS and Email reminder
          const result = await notificationService.sendAppointmentReminder(appointment);

          // Mark reminder as sent
          appointment.reminderSent = true;
          appointment.reminderSentAt = new Date();
          await appointment.save();

          sentCount++;

          console.log(`✅ 24-hour reminder sent to ${appointment.patient.name} (Token: ${appointment.tokenNumber})`);
          console.log(`   📱 SMS: ${result.sms.success ? 'Sent' : 'Failed'}${result.sms.demo ? ' (Demo)' : ''}`);
          console.log(`   📧 Email: ${result.email.success ? 'Sent' : 'Failed'}${result.email.demo ? ' (Demo)' : ''}`);

        } catch (error) {
          console.error(`❌ Error sending 24-hour reminder for appointment ${appointment._id}:`, error.message);
        }
      }

      this.remindersSent += sentCount;

      console.log(`✅ Reminder job completed: ${thirtyMinCount} 30-min reminders + ${sentCount} 24-hour reminders sent`);
      console.log(`📊 Total 30-min reminders: ${this.thirtyMinReminders} | Total 24-hour reminders: ${this.remindersSent}`);

    } catch (error) {
      console.error('❌ Error in reminder job:', error);
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Run the job manually (for testing)
   */
  async runNow() {
    console.log('🧪 Running reminder job manually...');
    await this.sendReminders();
  }

  /**
   * Get job status
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      lastRun: this.lastRun,
      remindersSent: this.remindersSent,
      thirtyMinReminders: this.thirtyMinReminders,
      schedule: this.jobSchedule,
      active: this.job ? true : false
    };
  }
}

// Create singleton instance
const appointmentReminderJob = new AppointmentReminderJob();

module.exports = appointmentReminderJob;
