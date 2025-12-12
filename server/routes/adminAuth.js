const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');
const { generateToken, verifyToken } = require('../middleware/auth');
const notificationService = require('../services/notificationService');

// Admin Signup
router.post('/signup', async (req, res) => {
  try {
    const { username, email, password, hospitalCode } = req.body;

    // Check if admin already exists
    const existingAdmin = await Admin.findOne({ $or: [{ email }, { username }] });
    if (existingAdmin) {
      return res.status(400).json({ message: 'Admin already exists' });
    }

    // Create new admin
    const admin = new Admin({
      username,
      email,
      password,
      hospitalCode
    });

    await admin.save();

    // Generate token
    const token = generateToken(admin._id, admin.role);

    res.status(201).json({
      message: 'Admin registered successfully',
      token,
      user: {
        userId: admin._id,
        id: admin._id,
        username: admin.username,
        email: admin.email,
        role: admin.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Admin Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find admin
    const admin = await Admin.findOne({ email });
    if (!admin) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Generate token
    const token = generateToken(admin._id, admin.role);

    res.json({
      message: 'Login successful',
      token,
      user: {
        userId: admin._id,
        id: admin._id,
        username: admin.username,
        email: admin.email,
        role: admin.role
      }
    });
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

    // Find admin by email
    const admin = await Admin.findOne({ email });
    if (!admin) {
      return res.status(404).json({ message: 'No admin account found with this email address' });
    }

    // Generate 6-digit verification code
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const resetTokenExpiry = Date.now() + 600000; // 10 minutes for code

    // Save verification code to admin
    admin.resetPasswordToken = verificationCode;
    admin.resetPasswordExpiry = resetTokenExpiry;
    await admin.save();

    // Send email with verification code
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #DC2626 0%, #B91C1C 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 28px;">🔐 Admin Password Reset</h1>
        </div>
        
        <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">Hi <strong>${admin.username}</strong>!</p>
          
          <p style="font-size: 16px; color: #374151; line-height: 1.6;">
            We received a request to reset your admin password for Smart Queue Management System.
          </p>
          
          <div style="background: #F3F4F6; border: 2px solid #DC2626; border-radius: 12px; padding: 25px; text-align: center; margin: 30px 0;">
            <p style="font-size: 14px; color: #6B7280; margin-bottom: 10px;">Your admin verification code is:</p>
            <div style="font-size: 36px; font-weight: bold; color: #DC2626; letter-spacing: 8px; font-family: 'Courier New', monospace;">
              ${verificationCode}
            </div>
          </div>
          
          <p style="font-size: 16px; color: #374151; text-align: center; margin: 20px 0;">
            Enter this code on the admin password reset page to continue.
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
      admin.email,
      '🔐 Admin Password Reset Verification Code - Smart Queue',
      emailHtml,
      { type: 'admin_password_reset', adminId: admin._id, verificationCode }
    );

    if (emailResult.success) {
      res.json({ message: 'Verification code has been sent to your email' });
    } else {
      res.status(500).json({ message: 'Failed to send verification code email' });
    }

  } catch (error) {
    console.error('Admin forgot password error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Validate admin verification code
router.post('/validate-verification-code', async (req, res) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      return res.status(400).json({ message: 'Email and verification code are required' });
    }

    const admin = await Admin.findOne({
      email,
      resetPasswordToken: code,
      resetPasswordExpiry: { $gt: Date.now() }
    });

    if (!admin) {
      return res.status(400).json({ message: 'Invalid or expired verification code' });
    }

    res.json({ message: 'Verification code is valid' });
  } catch (error) {
    console.error('Admin code validation error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Reset admin password with verification code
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

    // Find admin with valid code
    const admin = await Admin.findOne({
      email,
      resetPasswordToken: code,
      resetPasswordExpiry: { $gt: Date.now() }
    });

    if (!admin) {
      return res.status(400).json({ message: 'Invalid or expired verification code' });
    }

    // Set new password (the pre-save middleware will hash it)
    admin.password = password;
    admin.resetPasswordToken = undefined;
    admin.resetPasswordExpiry = undefined;
    await admin.save();

    res.json({ message: 'Password reset successful' });
  } catch (error) {
    console.error('Admin reset password error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
