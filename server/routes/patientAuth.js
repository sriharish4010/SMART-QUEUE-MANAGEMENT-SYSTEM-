const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const Patient = require('../models/Patient');
const { generateToken } = require('../middleware/auth');
const notificationService = require('../services/notificationService');

// Patient Signup
router.post('/signup', async (req, res) => {
  try {
    const { name, age, gender, place, phone, email, password } = req.body;

    // Check if patient already exists
    const existingPatient = await Patient.findOne({ $or: [{ email }, { phone }] });
    if (existingPatient) {
      return res.status(400).json({ message: 'Patient already exists' });
    }

    // Create new patient
    const patient = new Patient({
      name,
      age,
      gender,
      place,
      phone,
      email,
      password
    });

    await patient.save();

    // Generate token
    const token = generateToken(patient._id, patient.role);

    res.status(201).json({
      message: 'Patient registered successfully',
      token,
      user: {
        userId: patient._id,
        id: patient._id,
        name: patient.name,
        email: patient.email,
        phone: patient.phone,
        role: patient.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Patient Login
router.post('/login', async (req, res) => {
  try {
    const { emailOrPhone, password } = req.body;

    // Find patient by email or phone
    const patient = await Patient.findOne({
      $or: [{ email: emailOrPhone }, { phone: emailOrPhone }]
    });

    if (!patient) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await patient.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Generate token
    const token = generateToken(patient._id, patient.role);

    console.log('🔍 Patient login successful:', {
      userId: patient._id,
      name: patient.name,
      email: patient.email,
      role: patient.role
    });

    res.json({
      message: 'Login successful',
      token,
      user: {
        userId: patient._id,
        id: patient._id,
        name: patient.name,
        email: patient.email,
        phone: patient.phone,
        role: patient.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Forgot Password
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    // Find patient by email
    const patient = await Patient.findOne({ email });
    if (!patient) {
      return res.status(404).json({ message: 'No account found with this email address' });
    }

    // Generate 6-digit verification code
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const resetTokenExpiry = Date.now() + 600000; // 10 minutes for code

    // Save verification code to patient
    patient.resetPasswordToken = verificationCode;
    patient.resetPasswordExpiry = resetTokenExpiry;
    await patient.save();

    // Send email with verification code
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #3B82F6 0%, #2563EB 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 28px;">🔐 Password Reset Code</h1>
        </div>
        
        <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">Hi <strong>${patient.name}</strong>!</p>
          
          <p style="font-size: 16px; color: #374151; line-height: 1.6;">
            We received a request to reset your password for your Smart Queue account.
          </p>
          
          <div style="background: #F3F4F6; border: 2px solid #3B82F6; border-radius: 12px; padding: 25px; text-align: center; margin: 30px 0;">
            <p style="font-size: 14px; color: #6B7280; margin-bottom: 10px;">Your verification code is:</p>
            <div style="font-size: 36px; font-weight: bold; color: #3B82F6; letter-spacing: 8px; font-family: 'Courier New', monospace;">
              ${verificationCode}
            </div>
          </div>
          
          <p style="font-size: 16px; color: #374151; text-align: center; margin: 20px 0;">
            Enter this code on the password reset page to continue.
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
      patient.email,
      '🔐 Password Reset Verification Code - Smart Queue',
      emailHtml,
      { type: 'password_reset', patientId: patient._id, verificationCode }
    );

    if (emailResult.success) {
      res.json({ message: 'Verification code has been sent to your email' });
    } else {
      res.status(500).json({ message: 'Failed to send verification code email' });
    }

  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Validate verification code
router.post('/validate-verification-code', async (req, res) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      return res.status(400).json({ message: 'Email and verification code are required' });
    }

    const patient = await Patient.findOne({
      email,
      resetPasswordToken: code,
      resetPasswordExpiry: { $gt: Date.now() }
    });

    if (!patient) {
      return res.status(400).json({ message: 'Invalid or expired verification code' });
    }

    res.json({ message: 'Verification code is valid' });
  } catch (error) {
    console.error('Code validation error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Reset password with verification code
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

    // Find patient with valid code
    const patient = await Patient.findOne({
      email,
      resetPasswordToken: code,
      resetPasswordExpiry: { $gt: Date.now() }
    });

    if (!patient) {
      return res.status(400).json({ message: 'Invalid or expired verification code' });
    }

    // Set new password (the pre-save middleware will hash it)
    patient.password = password;
    patient.resetPasswordToken = undefined;
    patient.resetPasswordExpiry = undefined;
    await patient.save();

    res.json({ message: 'Password reset successful' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get all patients (public for basic info, admin gets more details)
router.get('/', async (req, res) => {
  try {
    const patients = await Patient.find().select('-password');
    res.json(patients);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
