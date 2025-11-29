# 📧 Prescription Email Workflow Guide

## Overview
When a doctor completes an appointment, the system automatically emails the prescription to the patient **IF** a prescription was created and linked to that appointment.

---

## ✅ Correct Workflow (Emails are sent)

### Step 1: Create Prescription
1. Doctor logs into their dashboard
2. Scroll down to **"E-Prescription"** section
3. Click **"Create New Prescription"** button
4. Fill in the form:
   - **Select Patient** - Choose the patient from dropdown
   - **Select Appointment** ⚠️ **REQUIRED** - Must select the appointment
   - Enter diagnosis
   - Add medications (dosage, frequency, duration)
   - Add any additional notes
5. Click **"Create Prescription"**
6. ✅ Success message appears with instructions

### Step 2: Complete Appointment
1. Go to **"Patient Queue"** section
2. Find the patient's appointment
3. Progress through statuses:
   - **Scheduled** → Click "Start Queue" → **Waiting**
   - **Waiting** → Click "Start Consultation" → **In Progress**
   - **In Progress** → Click "Complete" → **Completed**
4. Confirm the completion dialog (it reminds you about prescriptions)
5. ✅ **Emails are automatically sent:**
   - Admin notification email (to all admins)
   - **Prescription email** (to patient's email address)

---

## ❌ Why Emails Don't Send

### Common Issues:

1. **No Prescription Created**
   - If you complete an appointment without creating a prescription first
   - Solution: Always create prescription before completing

2. **Prescription Not Linked to Appointment**
   - Old prescriptions had optional appointment field
   - **NOW FIXED**: Appointment field is now required
   - Solution: Always select the appointment when creating prescription

3. **Patient Email Missing**
   - Patient didn't provide email during registration
   - Check patient profile for valid email
   - Solution: Update patient email before completing

4. **Email Service Configuration Issues**
   - Gmail app password expired or revoked
   - Rate limiting by Gmail (too many emails)
   - Network connectivity issues
   - Check server logs for specific errors

---

## 🔍 How to Verify Email Was Sent

### Check Admin Dashboard
1. Go to Admin Dashboard
2. Click on **"Messages"** tab
3. Look for recent messages with:
   - Type: **Email**
   - Subject: "💊 Your Prescription - RX-XXXXXX-XXXXX"
   - Status: **Sent** (green) or **Failed** (red)

### Check Server Logs
Look for these console messages:
```
🔍 Checking for prescription for appointment <id>
📋 Prescription found: Yes
📧 Patient email: patient@email.com
📤 Preparing to send prescription email
✅ Prescription email sent successfully to patient@email.com
```

If prescription not found:
```
⚠️ No prescription found for appointment <id> - skipping prescription email
```

---

## 📋 Email Configuration

### Current Setup (from .env file):
```
EMAIL_USER=shharish0123@gmail.com
EMAIL_PASSWORD=pelsrxnkjzkliuwf
```

### Gmail App Password Setup:
1. Go to Google Account Settings
2. Security → 2-Step Verification (must be enabled)
3. App Passwords → Generate new password
4. Use this password in EMAIL_PASSWORD (not your regular Gmail password)

### Troubleshooting Email Issues:
- Verify Gmail app password is valid
- Check if 2FA is enabled on Gmail account
- Ensure "Less secure app access" is NOT needed (app passwords work better)
- Check Gmail sending limits (500 emails/day for free Gmail)

---

## 📧 What the Patient Receives

### Email Contents:
1. **Subject**: "💊 Your Prescription - RX-202511-00001"
2. **Header**: Professional gradient header with prescription icon
3. **Prescription Details**:
   - Prescription number
   - Date issued
   - Patient information (name, age, gender, phone)
   - Doctor information (name, specialization, contact)
   - Diagnosis
   - Complete medication list with:
     - Medicine name
     - Dosage
     - Frequency
     - Duration
     - Special instructions
   - Additional notes (if any)
   - Follow-up date (if scheduled)
4. **Footer**: Doctor's signature area and disclaimer

---

## 🎯 Best Practices

### For Doctors:
1. ✅ Always create prescription **BEFORE** completing appointment
2. ✅ Always select the correct appointment when creating prescription
3. ✅ Verify patient has valid email address
4. ✅ Read the confirmation dialog when clicking Complete
5. ✅ Double-check medication details before saving

### For Admins:
1. ✅ Monitor the Messages tab for failed emails
2. ✅ Ensure patient records have valid email addresses
3. ✅ Keep Gmail app password updated and valid
4. ✅ Check email sending limits haven't been exceeded
5. ✅ Review server logs regularly for email errors

---

## 🔧 Recent Fixes Applied

### 1. Enhanced Logging
- Added detailed console logs to track email sending
- Shows whether prescription exists
- Shows patient email address
- Shows success/failure status

### 2. Required Appointment Field
- Changed appointment field from "Optional" to "Required"
- Added helpful tooltip about email notification
- Shows appointment status in dropdown
- Displays tip about email sending

### 3. Confirmation Dialog
- Warning dialog before completing appointment
- Reminds doctor to create prescription first
- Provides step-by-step instructions
- Can cancel if prescription not ready

### 4. Better Success Messages
- Detailed success message after creating prescription
- Explains when email will be sent
- Provides next steps clearly
- Confirmation after completing appointment

---

## 📞 Support

If prescription emails are still not being sent after following this guide:

1. Check server console logs for detailed error messages
2. Verify email configuration in `.env` file
3. Test email sending using the test notifications endpoint
4. Check Gmail account for any security alerts or blocks
5. Review the Messages tab in Admin Dashboard for failed message details

---

## 🎓 Training Checklist for Doctors

- [ ] Understand: Prescriptions must be created **before** completing appointment
- [ ] Know how to access E-Prescription section
- [ ] Can create a new prescription with all required fields
- [ ] Always select the appointment when creating prescription
- [ ] Understand the appointment status flow (scheduled → waiting → in-progress → completed)
- [ ] Read and understand the completion confirmation dialog
- [ ] Know where to check if email was sent successfully
- [ ] Understand what the patient receives in their email

---

## ✨ Summary

**The system works perfectly when:**
1. ✅ Prescription is created first
2. ✅ Appointment is linked to the prescription
3. ✅ Patient has valid email address
4. ✅ Email service is properly configured
5. ✅ Appointment is completed using the Complete button

Following these steps ensures patients receive their prescriptions via email automatically! 🎉
