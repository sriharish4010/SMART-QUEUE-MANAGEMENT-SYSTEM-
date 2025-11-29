const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const Doctor = require('../models/Doctor');
const { generateToken, verifyToken } = require('../middleware/auth');
const notificationService = require('../services/notificationService');

// Doctor Signup
router.post('/signup', async (req, res) => {
  try {
    const { name, specialization, experience, contact, email, availableDays, password } = req.body;

    // Check if doctor already exists
    const existingDoctor = await Doctor.findOne({ email });
    if (existingDoctor) {
      return res.status(400).json({ message: 'Doctor already exists' });
    }

    // Create new doctor
    const doctor = new Doctor({
      name,
      specialization,
      experience,
      contact,
      email,
      availableDays,
      password
    });

    await doctor.save();

    // Generate token
    const token = generateToken(doctor._id, doctor.role);

    res.status(201).json({
      message: 'Doctor registered successfully',
      token,
      user: {
        userId: doctor._id,
        id: doctor._id,
        name: doctor.name,
        email: doctor.email,
        specialization: doctor.specialization,
        role: doctor.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Doctor Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find doctor
    const doctor = await Doctor.findOne({ email });
    if (!doctor) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await doctor.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Generate token
    const token = generateToken(doctor._id, doctor.role);

    res.json({
      message: 'Login successful',
      token,
      user: {
        userId: doctor._id,
        id: doctor._id,
        name: doctor.name,
        email: doctor.email,
        specialization: doctor.specialization,
        role: doctor.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get all doctors (public for dropdown, admin gets more details)
router.get('/', async (req, res) => {
  try {
    const doctors = await Doctor.find().select('-password');
    res.json(doctors);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get current doctor details
router.get('/me', verifyToken, async (req, res) => {
  try {
    const doctorId = req.user.userId;
    const doctor = await Doctor.findById(doctorId).select('-password');
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    res.json(doctor);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update doctor status
router.put('/status', verifyToken, async (req, res) => {
  try {
    const doctorId = req.user.userId;
    const { status } = req.body;

    if (!['available', 'busy', 'on-break'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status value' });
    }

    const doctor = await Doctor.findByIdAndUpdate(
      doctorId,
      { status },
      { new: true }
    ).select('-password');

    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    res.json({ message: 'Status updated successfully', doctor });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Forgot password endpoint
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    // Find doctor by email
    const doctor = await Doctor.findOne({ email });
    if (!doctor) {
      return res.status(404).json({ message: 'No doctor account found with this email address' });
    }

    // Generate 6-digit verification code
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const resetTokenExpiry = Date.now() + 600000; // 10 minutes for code

    // Save verification code to doctor
    doctor.resetPasswordToken = verificationCode;
    doctor.resetPasswordExpiry = resetTokenExpiry;
    await doctor.save();

    // Send email with verification code
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #059669 0%, #047857 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 28px;">⚕️ Doctor Password Reset</h1>
        </div>
        
        <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">Hi Dr. <strong>${doctor.name}</strong>!</p>
          
          <p style="font-size: 16px; color: #374151; line-height: 1.6;">
            We received a request to reset your doctor password for Smart Queue Management System.
          </p>
          
          <div style="background: #F3F4F6; border: 2px solid #059669; border-radius: 12px; padding: 25px; text-align: center; margin: 30px 0;">
            <p style="font-size: 14px; color: #6B7280; margin-bottom: 10px;">Your doctor verification code is:</p>
            <div style="font-size: 36px; font-weight: bold; color: #059669; letter-spacing: 8px; font-family: 'Courier New', monospace;">
              ${verificationCode}
            </div>
          </div>
          
          <p style="font-size: 16px; color: #374151; text-align: center; margin: 20px 0;">
            Enter this code on the doctor password reset page to continue.
          </p>
          
          <div style="background: #FEF3C7; border: 1px solid #F59E0B; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0; color: #92400E; font-size: 14px;">
              ⚠️ This code will expire in 10 minutes for security reasons.
            </p>
          </div>
          
          <p style="font-size: 14px; color: #6B7280;">
            If you didn't request this password reset, please ignore this email. Your password will remain unchanged.
          </p>
        </div>
        
        <div style="text-align: center; margin-top: 20px; color: #9CA3AF; font-size: 12px;">
          <p>Smart Queue Management System</p>
          <p>This is an automated message. Please do not reply.</p>
        </div>
      </div>
    `;

    const emailResult = await notificationService.sendEmail(
      doctor.email,
      '⚕️ Doctor Password Reset Verification Code - Smart Queue',
      emailHtml,
      { type: 'doctor_password_reset', doctorId: doctor._id, verificationCode }
    );

    if (emailResult.success) {
      res.json({ message: 'Verification code has been sent to your email' });
    } else {
      res.status(500).json({ message: 'Failed to send verification code email' });
    }

  } catch (error) {
    console.error('Doctor forgot password error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Validate doctor verification code
router.post('/validate-verification-code', async (req, res) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      return res.status(400).json({ message: 'Email and verification code are required' });
    }

    const doctor = await Doctor.findOne({
      email,
      resetPasswordToken: code,
      resetPasswordExpiry: { $gt: Date.now() }
    });

    if (!doctor) {
      return res.status(400).json({ message: 'Invalid or expired verification code' });
    }

    res.json({ message: 'Verification code is valid' });
  } catch (error) {
    console.error('Doctor code validation error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Reset doctor password with verification code
router.post('/reset-password', async (req, res) => {
  try {
    const { email, code, password } = req.body;

    // Validate input
    if (!email || !code || !password) {
      return res.status(400).json({ message: 'Email, verification code, and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }

    // Find doctor with valid code
    const doctor = await Doctor.findOne({
      email,
      resetPasswordToken: code,
      resetPasswordExpiry: { $gt: Date.now() }
    });

    if (!doctor) {
      return res.status(400).json({ message: 'Invalid or expired verification code' });
    }

    // Set new password (the pre-save middleware will hash it)
    doctor.password = password;
    doctor.resetPasswordToken = undefined;
    doctor.resetPasswordExpiry = undefined;
    await doctor.save();

    res.json({ message: 'Password reset successful' });
  } catch (error) {
    console.error('Doctor reset password error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
