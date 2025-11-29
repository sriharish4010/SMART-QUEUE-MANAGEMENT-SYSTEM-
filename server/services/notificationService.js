const twilio = require('twilio');
const nodemailer = require('nodemailer');
const Message = require('../models/Message');

// Twilio Configuration (you'll need to set these in .env file)
const accountSid = process.env.TWILIO_ACCOUNT_SID || 'your_account_sid';
const authToken = process.env.TWILIO_AUTH_TOKEN || 'your_auth_token';
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER || '+1234567890';

// Initialize Twilio client (only if credentials are provided)
let twilioClient = null;
let twilioEnabled = false;
try {
  if (accountSid !== 'your_account_sid' && authToken !== 'your_auth_token') {
    twilioClient = twilio(accountSid, authToken);
    console.log('ℹ️ Twilio client initialized, verifying credentials...');
    // verify credentials by fetching account details
    twilioClient.api.accounts(accountSid)
      .fetch()
      .then(acc => {
        console.log('✅ Twilio SMS module verified for account:', acc.sid);
        twilioEnabled = true;
      })
      .catch(err => {
        console.error('⚠️ Twilio verification failed:', err.message);
        console.error('SMS features will run in demo/disabled mode until credentials are fixed');
        twilioEnabled = false;
      });
  } else {
    console.log('⚠️ Twilio not configured - SMS features in demo mode');
  }
} catch (error) {
  console.error('❌ Twilio initialization error:', error.message);
  console.log('SMS features will run in demo mode');
}

// Email Configuration
// Supports three modes (in order):
// 1) Explicit SMTP via EMAIL_HOST/EMAIL_PORT/EMAIL_SECURE
// 2) Gmail via EMAIL_USER/EMAIL_PASSWORD (service: 'gmail')
// 3) Ethereal test account (auto-created when no credentials provided) — good for local development

let emailTransporter;
let emailEnabled = false;
(async () => {
  try {
    const user = process.env.EMAIL_USER;
    const pass = process.env.EMAIL_PASSWORD;
    const host = process.env.EMAIL_HOST;
    const port = process.env.EMAIL_PORT;
    const secure = process.env.EMAIL_SECURE === 'true';

    if (host) {
      // Explicit SMTP configuration
      emailTransporter = nodemailer.createTransport({
        host,
        port: port ? parseInt(port, 10) : (secure ? 465 : 587),
        secure: secure === true,
        auth: user && pass ? { user, pass } : undefined,
        tls: {
          // do not fail on invalid certs in local/test environments unless explicitly required
          rejectUnauthorized: process.env.EMAIL_REJECT_UNAUTHORIZED !== 'false'
        }
      });
      console.log('ℹ️ Using explicit SMTP host for email');
    } else if (user && pass) {
      // Gmail (service) config - use port 587 with STARTTLS for better compatibility
      emailTransporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 587,
        secure: false, // use STARTTLS
        auth: { user, pass },
        tls: {
          rejectUnauthorized: false // Allow self-signed certificates in development
        }
      });
      console.log('ℹ️ Using Gmail SMTP for email (port 587/STARTTLS)');
    } else {
      // No credentials provided — create Ethereal test account for local/dev testing
      console.log('⚠️ No email credentials found — creating Ethereal test account for local development');
      const testAccount = await nodemailer.createTestAccount();
      emailTransporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: { user: testAccount.user, pass: testAccount.pass }
      });
      console.log('✅ Ethereal test account created (development only)');
      console.log(`   Test account user: ${testAccount.user}`);
      console.log(`   Test account pass: ${testAccount.pass}`);
    }

    // Verify transporter connectivity
    await emailTransporter.verify();
    emailEnabled = true;
    console.log('✅ Email transporter verified and ready to send messages');
  } catch (err) {
    emailEnabled = false;
    console.error('⚠️ Email transporter verification failed:', err && err.message ? err.message : err);
    console.error('Emails will run in demo/disabled mode until credentials are fixed');
  }
})();

// Send SMS notification
const sendSMS = async (phoneNumber, message, metadata = {}) => {
  // Format phone number - ensure it starts with + and country code
  let formattedPhone = phoneNumber;
  
  // Remove any spaces, dashes, or parentheses
  formattedPhone = formattedPhone.replace(/[\s\-\(\)]/g, '');
  
  // If it doesn't start with +, add +91 (India) as default
  if (!formattedPhone.startsWith('+')) {
    // If it starts with 91, just add +
    if (formattedPhone.startsWith('91')) {
      formattedPhone = '+' + formattedPhone;
    } 
    // If it's a 10-digit Indian number, add +91
    else if (formattedPhone.length === 10 && /^[6-9]\d{9}$/.test(formattedPhone)) {
      formattedPhone = '+91' + formattedPhone;
    }
    // Otherwise, add + if it looks like it has a country code
    else if (formattedPhone.length > 10) {
      formattedPhone = '+' + formattedPhone;
    }
  }
  
  console.log(`📱 Formatting phone: ${phoneNumber} -> ${formattedPhone}`);
  
  const messageLog = new Message({
    type: 'sms',
    recipient: formattedPhone,
    content: message,
    status: 'pending',
    metadata
  });

  try {
    if (!twilioClient || !twilioEnabled) {
      console.warn('SMS sending skipped: Twilio not configured/verified for:', formattedPhone);
      messageLog.status = 'failed';
      messageLog.error = 'twilio not verified';
      await messageLog.save();
      return { success: false, error: 'twilio not verified', demo: true };
    }

    const result = await twilioClient.messages.create({
      body: message,
      from: twilioPhoneNumber,
      to: formattedPhone
    });

    console.log('SMS sent successfully:', result.sid);
    messageLog.status = 'sent';
    messageLog.sentAt = new Date();
    messageLog.metadata.messageId = result.sid;
    messageLog.metadata.provider = 'twilio';
    await messageLog.save();
    
    return { success: true, messageId: result.sid };
  } catch (error) {
    console.error('Error sending SMS:', error.message);
    messageLog.status = 'failed';
    messageLog.error = error.message;
    await messageLog.save();
    return { success: false, error: error.message };
  }
};

// Send Email notification
const sendEmail = async (to, subject, html, metadata = {}) => {
  const messageLog = new Message({
    type: 'email',
    recipient: to,
    subject,
    content: html,
    status: 'pending',
    metadata
  });

  if (!emailEnabled) {
    console.warn('Email sending skipped: transporter not verified/configured for:', to);
    messageLog.status = 'failed';
    messageLog.error = 'transporter not verified';
    await messageLog.save();
    return { success: false, error: 'transporter not verified', demo: true };
  }

  try {
    const mailOptions = {
      from: process.env.EMAIL_USER || 'Smart Queue System <noreply@smartqueue.com>',
      to,
      subject,
      html
    };

    const result = await emailTransporter.sendMail(mailOptions);
    console.log('Email sent successfully:', result.messageId);
    
    messageLog.status = 'sent';
    messageLog.sentAt = new Date();
    messageLog.metadata.messageId = result.messageId;
    messageLog.metadata.provider = 'smtp';
    await messageLog.save();
    
    return { success: true, messageId: result.messageId };
  } catch (error) {
    console.error('Error sending email:', error.message);
    messageLog.status = 'failed';
    messageLog.error = error.message;
    await messageLog.save();
    return { success: false, error: error.message };
  }
};

// Send Appointment Reminder
const sendAppointmentReminder = async (appointment) => {
  const { patient, doctor, date, timeSlot, tokenNumber } = appointment;
  
  const metadata = {
    appointmentId: appointment._id,
    tokenNumber,
    recipientName: patient.name,
    recipientId: patient._id,
    recipientModel: 'Patient'
  };
  
  const smsMessage = `🏥 Appointment Reminder\n\nHi ${patient.name}!\n\nYour appointment with Dr. ${doctor.name} (${doctor.specialization}) is scheduled for ${new Date(date).toLocaleDateString()} at ${timeSlot}.\n\nToken Number: ${tokenNumber}\n\nPlease arrive 15 minutes early.\n\n- Smart Queue Management`;

  const emailHtml = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9fafb; border-radius: 10px;">
      <div style="background: linear-gradient(135deg, #3B82F6 0%, #2563EB 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 28px;">🏥 Appointment Reminder</h1>
      </div>
      
      <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
        <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">Hi <strong>${patient.name}</strong>!</p>
        
        <p style="font-size: 16px; color: #374151; line-height: 1.6;">
          This is a friendly reminder about your upcoming appointment:
        </p>
        
        <div style="background: #EFF6FF; border-left: 4px solid #3B82F6; padding: 20px; margin: 20px 0; border-radius: 5px;">
          <table style="width: 100%; font-size: 15px; color: #1F2937;">
            <tr>
              <td style="padding: 8px 0;"><strong>👨‍⚕️ Doctor:</strong></td>
              <td style="padding: 8px 0;">Dr. ${doctor.name}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0;"><strong>🏥 Specialization:</strong></td>
              <td style="padding: 8px 0;">${doctor.specialization}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0;"><strong>📅 Date:</strong></td>
              <td style="padding: 8px 0;">${new Date(date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0;"><strong>🕒 Time:</strong></td>
              <td style="padding: 8px 0;">${timeSlot}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0;"><strong>🎫 Token:</strong></td>
              <td style="padding: 8px 0; font-size: 20px; font-weight: bold; color: #3B82F6;">#${tokenNumber}</td>
            </tr>
          </table>
        </div>
        
        <div style="background: #FEF3C7; border: 1px solid #F59E0B; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p style="margin: 0; color: #92400E; font-size: 14px;">
            ⚠️ <strong>Important:</strong> Please arrive 15 minutes before your scheduled time.
          </p>
        </div>
        
        <p style="font-size: 14px; color: #6B7280; margin-top: 30px; text-align: center;">
          Track your appointment status in real-time on our dashboard.
        </p>
        
        <div style="text-align: center; margin-top: 20px;">
          <a href="http://localhost:5176/patient/login" style="background: #3B82F6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
            View Dashboard
          </a>
        </div>
      </div>
      
      <div style="text-align: center; margin-top: 20px; color: #9CA3AF; font-size: 12px;">
        <p>Smart Queue Management System</p>
        <p>This is an automated message. Please do not reply.</p>
      </div>
    </div>
  `;

  // Send both SMS and Email
  const results = await Promise.all([
    sendSMS(patient.phone, smsMessage, metadata),
    sendEmail(patient.email, '🏥 Appointment Reminder - Smart Queue', emailHtml, metadata)
  ]);

  return {
    sms: results[0],
    email: results[1]
  };
};

// Send Queue Position Update
const sendQueueAlert = async (appointment, position) => {
  const { patient, doctor, tokenNumber } = appointment;
  
  const metadata = {
    appointmentId: appointment._id,
    tokenNumber,
    queuePosition: position,
    recipientName: patient.name,
    recipientId: patient._id,
    recipientModel: 'Patient'
  };
  
  let message = '';
  if (position === 1) {
    message = `🔔 You're NEXT!\n\nToken #${tokenNumber}\nDr. ${doctor.name} will see you shortly.\n\nPlease proceed to the consultation room.`;
  } else if (position <= 3) {
    message = `⏰ Queue Update\n\nToken #${tokenNumber}\nYou're ${position} in line!\nDr. ${doctor.name}\n\nPlease be ready.`;
  } else {
    message = `📍 Queue Update\n\nToken #${tokenNumber}\nCurrent position: ${position}\nDr. ${doctor.name}`;
  }

  return await sendSMS(patient.phone, message, metadata);
};

// Send Patient Arrival Notification to Doctor
const notifyDoctorOfPatientArrival = async (doctor, patient, appointment) => {
  const metadata = {
    appointmentId: appointment._id,
    tokenNumber: appointment.tokenNumber,
    recipientName: doctor.name,
    recipientId: doctor._id,
    recipientModel: 'Doctor'
  };
  
  const emailHtml = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #10B981 0%, #059669 100%); padding: 20px; border-radius: 10px; text-align: center;">
        <h2 style="color: white; margin: 0;">🚗 Patient Arrival Alert</h2>
      </div>
      
      <div style="background: white; padding: 20px; border: 1px solid #E5E7EB; border-radius: 0 0 10px 10px;">
        <p style="font-size: 16px; color: #374151;">Dear Dr. ${doctor.name},</p>
        
        <p style="font-size: 16px; color: #374151;">
          Your patient <strong>${patient.name}</strong> has arrived at the hospital premises.
        </p>
        
        <div style="background: #ECFDF5; border-left: 4px solid #10B981; padding: 15px; margin: 15px 0;">
          <p style="margin: 5px 0; color: #065F46;"><strong>Token Number:</strong> #${appointment.tokenNumber}</p>
          <p style="margin: 5px 0; color: #065F46;"><strong>Appointment Time:</strong> ${appointment.timeSlot}</p>
          <p style="margin: 5px 0; color: #065F46;"><strong>Patient Name:</strong> ${patient.name}</p>
          <p style="margin: 5px 0; color: #065F46;"><strong>Status:</strong> Checked In</p>
        </div>
        
        <p style="color: #6B7280; font-size: 14px; margin-top: 20px;">
          The patient is ready for consultation. Please check your dashboard for updated queue status.
        </p>
      </div>
    </div>
  `;

  return await sendEmail(doctor.email, '🚗 Patient Arrival - Token #' + appointment.tokenNumber, emailHtml, metadata);
};

// Send Your Turn Notification
const sendYourTurnNotification = async (appointment) => {
  const { patient, doctor, tokenNumber } = appointment;
  
  const metadata = {
    appointmentId: appointment._id,
    tokenNumber,
    recipientName: patient.name,
    recipientId: patient._id,
    recipientModel: 'Patient'
  };
  
  const smsMessage = `🎉 IT'S YOUR TURN!\n\nToken #${tokenNumber}\n\nDr. ${doctor.name} is ready to see you now.\n\n👉 Please proceed to Consultation Room immediately.\n\n- Smart Queue Management`;

  const emailHtml = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; text-align: center;">
      <div style="background: linear-gradient(135deg, #3B82F6 0%, #2563EB 100%); padding: 40px; border-radius: 15px; animation: pulse 2s infinite;">
        <h1 style="color: white; font-size: 36px; margin: 0;">🎉 IT'S YOUR TURN! 🎉</h1>
        <p style="color: white; font-size: 48px; font-weight: bold; margin: 20px 0;">Token #${tokenNumber}</p>
      </div>
      
      <div style="background: white; padding: 30px; margin-top: 20px; border-radius: 15px; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
        <p style="font-size: 20px; color: #1F2937; margin-bottom: 20px;">
          <strong>Dr. ${doctor.name}</strong> is ready to see you now!
        </p>
        
        <div style="background: #DBEAFE; padding: 20px; border-radius: 10px; margin: 20px 0;">
          <p style="font-size: 18px; color: #1E40AF; margin: 0;">
            👉 Please proceed to the <strong>Consultation Room</strong> immediately.
          </p>
        </div>
        
        <p style="color: #6B7280; font-size: 14px; margin-top: 30px;">
          Thank you for your patience!
        </p>
      </div>
    </div>
  `;

  return await Promise.all([
    sendSMS(patient.phone, smsMessage, metadata),
    sendEmail(patient.email, '🎉 YOUR TURN - Token #' + tokenNumber, emailHtml, metadata)
  ]);
};

// Send Booking Success Email
const sendBookingSuccessEmail = async (appointment, patient) => {
  const { doctor, date, timeSlot, tokenNumber, queuePosition, estimatedWaitTime } = appointment;
  
  const metadata = {
    appointmentId: appointment._id,
    tokenNumber,
    recipientName: patient.name,
    recipientId: patient._id,
    recipientModel: 'Patient'
  };
  
  const emailHtml = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9fafb;">
      <div style="background: linear-gradient(135deg, #10B981 0%, #059669 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 28px;">✅ Booking Confirmed!</h1>
      </div>
      
      <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
        <div style="text-align: center; margin-bottom: 20px;">
          <div style="background: #D1FAE5; width: 80px; height: 80px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;">
            <span style="font-size: 40px;">✓</span>
          </div>
        </div>
        
        <p style="font-size: 18px; color: #059669; text-align: center; font-weight: bold; margin-bottom: 10px;">
          Your appointment has been successfully booked!
        </p>
        
        <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">Dear <strong>${patient.name}</strong>,</p>
        
        <p style="font-size: 16px; color: #374151; line-height: 1.6;">
          Thank you for choosing our Smart Queue Management System. Your appointment has been confirmed with the following details:
        </p>
        
        <div style="background: #EFF6FF; border-left: 4px solid #3B82F6; padding: 20px; margin: 20px 0; border-radius: 5px;">
          <table style="width: 100%; font-size: 15px; color: #1F2937;">
            <tr>
              <td style="padding: 8px 0;"><strong>🎫 Token Number:</strong></td>
              <td style="padding: 8px 0; font-size: 24px; font-weight: bold; color: #3B82F6;">#${tokenNumber}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0;"><strong>👨‍⚕️ Doctor:</strong></td>
              <td style="padding: 8px 0;">Dr. ${doctor.name}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0;"><strong>🏥 Specialization:</strong></td>
              <td style="padding: 8px 0;">${doctor.specialization}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0;"><strong>📅 Date:</strong></td>
              <td style="padding: 8px 0;">${new Date(date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0;"><strong>🕒 Time Slot:</strong></td>
              <td style="padding: 8px 0;">${timeSlot}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0;"><strong>📍 Queue Position:</strong></td>
              <td style="padding: 8px 0;">#${queuePosition}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0;"><strong>⏱️ Estimated Wait:</strong></td>
              <td style="padding: 8px 0;">~${estimatedWaitTime} minutes</td>
            </tr>
          </table>
        </div>
        
        <div style="background: #FEF3C7; border: 1px solid #F59E0B; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p style="margin: 0; color: #92400E; font-size: 14px;">
            ⚠️ <strong>Important Reminders:</strong>
          </p>
          <ul style="color: #92400E; font-size: 14px; margin: 10px 0; padding-left: 20px;">
            <li>Please arrive 15 minutes before your scheduled time</li>
            <li>Bring your Token Number (#${tokenNumber}) for reference</li>
            <li>You will receive real-time queue updates via SMS and email</li>
            <li>Track your appointment status on our dashboard</li>
          </ul>
        </div>
        
        <div style="text-align: center; margin-top: 30px;">
          <a href="http://localhost:5173/patient/dashboard" style="background: #3B82F6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
            View My Appointments
          </a>
        </div>
        
        <p style="font-size: 14px; color: #6B7280; margin-top: 30px; text-align: center;">
          If you need to cancel or reschedule, please do so at least 24 hours in advance.
        </p>
      </div>
      
      <div style="text-align: center; margin-top: 20px; color: #9CA3AF; font-size: 12px;">
        <p>Smart Queue Management System</p>
        <p>For assistance, contact us at support@smartqueue.com</p>
        <p>This is an automated message. Please do not reply.</p>
      </div>
    </div>
  `;

  return await sendEmail(
    patient.email, 
    '✅ Appointment Confirmed - Token #' + tokenNumber, 
    emailHtml, 
    metadata
  );
};

// Send Booking Failure Email
const sendBookingFailureEmail = async (patientEmail, patientName, reason = '') => {
  const emailHtml = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9fafb;">
      <div style="background: linear-gradient(135deg, #EF4444 0%, #DC2626 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 28px;">❌ Booking Failed</h1>
      </div>
      
      <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
        <div style="text-align: center; margin-bottom: 20px;">
          <div style="background: #FEE2E2; width: 80px; height: 80px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;">
            <span style="font-size: 40px;">✖</span>
          </div>
        </div>
        
        <p style="font-size: 18px; color: #DC2626; text-align: center; font-weight: bold; margin-bottom: 10px;">
          Unable to Complete Your Booking
        </p>
        
        <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">Dear <strong>${patientName}</strong>,</p>
        
        <p style="font-size: 16px; color: #374151; line-height: 1.6;">
          We apologize, but we were unable to process your appointment booking request.
        </p>
        
        ${reason ? `
        <div style="background: #FEE2E2; border-left: 4px solid #DC2626; padding: 20px; margin: 20px 0; border-radius: 5px;">
          <p style="margin: 0; color: #991B1B; font-size: 15px;">
            <strong>Reason:</strong> ${reason}
          </p>
        </div>
        ` : ''}
        
        <div style="background: #DBEAFE; border-left: 4px solid #3B82F6; padding: 20px; margin: 20px 0; border-radius: 5px;">
          <p style="margin: 0 0 10px 0; color: #1E40AF; font-size: 15px; font-weight: bold;">
            What you can do:
          </p>
          <ul style="color: #1E40AF; font-size: 14px; margin: 0; padding-left: 20px;">
            <li>Please try booking again in a few moments</li>
            <li>Check if you have selected a valid doctor and time slot</li>
            <li>Ensure the selected date is not in the past</li>
            <li>If the problem persists, contact our support team</li>
          </ul>
        </div>
        
        <div style="text-align: center; margin-top: 30px;">
          <a href="http://localhost:5173/patient/dashboard" style="background: #3B82F6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
            Try Booking Again
          </a>
        </div>
        
        <p style="font-size: 14px; color: #6B7280; margin-top: 30px; text-align: center;">
          We're here to help! Contact our support team if you continue to experience issues.
        </p>
      </div>
      
      <div style="text-align: center; margin-top: 20px; color: #9CA3AF; font-size: 12px;">
        <p>Smart Queue Management System</p>
        <p>Support: support@smartqueue.com | Phone: +1-800-SMARTQ</p>
        <p>This is an automated message. Please do not reply.</p>
      </div>
    </div>
  `;

  return await sendEmail(
    patientEmail, 
    '❌ Appointment Booking Failed - Action Required', 
    emailHtml, 
    { recipientName: patientName }
  );
};

module.exports = {
  sendSMS,
  sendEmail,
  sendAppointmentReminder,
  sendQueueAlert,
  notifyDoctorOfPatientArrival,
  sendYourTurnNotification,
  sendBookingSuccessEmail,
  sendBookingFailureEmail
};
