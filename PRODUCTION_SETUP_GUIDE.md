# 🚀 Production Setup Guide - Smart Queue Management System

**Date:** November 13, 2025  
**Status:** Database Cleared - Ready for Production Data

---

## ✅ Current System Status

- 🗄️ **Database:** MongoDB Atlas (Connected)
- 🌐 **Server:** Running on http://localhost:5000
- 💻 **Client:** Running on http://localhost:5173
- 📊 **Data:** EMPTY (All mock data removed)
- 🔔 **Notifications:** Twilio SMS + Gmail Email (Configured)
- ⏰ **Cron Jobs:** Appointment reminders (Active - runs every hour)
- 📍 **Location Tracking:** Ready
- 📄 **Reports:** PDF + Excel generation (Ready)

---

## 📋 Step-by-Step Production Setup

### **STEP 1: Create Admin Account** 👨‍💼

1. **Open your browser** and go to:
   ```
   http://localhost:5173/admin/signup
   ```

2. **Fill in the admin registration form:**
   - **Username:** `hospitaladmin` (or your choice)
   - **Email:** Your real email address (e.g., `admin@yourhospital.com`)
   - **Password:** Strong password (min 6 characters)
   - **Hospital Code:** Your hospital identifier (e.g., `HOSP2025`)

3. **Click "Sign Up"**

4. **You'll be logged in automatically** and redirected to the Admin Dashboard

5. **What you can do as Admin:**
   - View all system statistics
   - Monitor patient locations
   - Manage doctors and patients
   - Generate reports (PDF/Excel)
   - View queue status across all doctors

---

### **STEP 2: Create Doctor Accounts** 👨‍⚕️

1. **Open a new browser tab** (or logout from admin) and go to:
   ```
   http://localhost:5173/doctor/signup
   ```

2. **Register each doctor with their details:**
   - **Full Name:** e.g., `Dr. John Smith`
   - **Email:** Doctor's email (e.g., `john.smith@hospital.com`)
   - **Password:** Secure password
   - **Contact Number:** Phone number (e.g., `+1234567890`)
   - **Specialization:** Medical specialty (e.g., `Cardiology`, `Neurology`, `Pediatrics`)
   - **Years of Experience:** Number of years (e.g., `10`)
   - **Available Days:** Select days (e.g., Monday, Tuesday, Wednesday, Thursday, Friday)

3. **Click "Sign Up"**

4. **Repeat for each doctor** in your hospital

5. **What doctors can do:**
   - View their appointment queue
   - Manage appointment status (waiting → in-progress → completed)
   - See patient location tracking
   - Update queue positions
   - Mark appointments as cancelled

---

### **STEP 3: Patient Registration** 👥

**Option A: Patients Self-Register**

1. Share this link with patients:
   ```
   http://localhost:5173/patient/signup
   ```

2. Patients fill in their details:
   - **Full Name**
   - **Email Address**
   - **Password**
   - **Phone Number** (for SMS notifications)
   - **Age**
   - **Gender**
   - **Location/Place**

3. Patients can then:
   - Login to their dashboard
   - Book appointments with available doctors
   - View queue position
   - Enable location tracking
   - Receive SMS/Email notifications

**Option B: Admin/Staff Creates Patient Accounts**

- Use the same signup page to pre-register patients
- Provide credentials to patients

---

### **STEP 4: Create First Appointments** 📅

1. **Login as Patient:**
   ```
   http://localhost:5173/patient/login
   ```

2. **Book an appointment:**
   - Select a doctor from the list
   - Choose available date
   - Select time slot
   - Add description (optional)
   - Submit

3. **Patient will receive:**
   - Token number
   - Queue position
   - Estimated wait time
   - SMS notification (if configured)
   - Email notification

---

## 🔔 Notification Configuration

### **Already Configured:**
- ✅ Twilio SMS (configured in `.env`)
- ✅ Gmail SMTP (configured in `.env`)
- ✅ Appointment reminders (24 hours before)
- ✅ Queue position alerts (when position ≤ 3)
- ✅ "Your turn" notifications (when status = in-progress)
- ✅ Doctor arrival notifications

### **Test Notifications:**
Open in browser: `http://localhost:5000/test-notifications.html`

---

## 📊 Admin Dashboard Features

Once logged in as admin, you'll have access to:

### **Overview Tab:**
- Total patients count
- Total doctors count
- Today's appointments
- Active queues

### **📊 Dashboard Tab (NEW!):**
- Real-time statistics
- Performance metrics
- Status distribution charts
- Peak hours visualization
- Recent activity
- Auto-refresh every 30 seconds

### **📍 Patient Locations Tab:**
- Shows patients within next 5 tokens
- Real-time location tracking
- Distance from hospital
- ETA calculation
- Queue position

### **Doctors Tab:**
- List of all registered doctors
- Specializations
- Experience
- Contact information

### **Patients Tab:**
- List of all registered patients
- Demographics
- Contact information

### **📄 Report Generator Tab (NEW!):**
- Download PDF reports
- Download Excel reports (3 sheets)
- Advanced filters (date, doctor, status)
- Quick actions (Today, Week, Month)
- Summary statistics

---

## 🎯 Production Checklist

Before going live, verify:

- [ ] Admin account created and working
- [ ] At least 2-3 doctors registered
- [ ] Test patient accounts created
- [ ] Test appointment booking works
- [ ] SMS notifications working (check Twilio dashboard)
- [ ] Email notifications working (check inbox)
- [ ] Queue management working
- [ ] Location tracking functional
- [ ] Reports generating correctly (PDF & Excel)
- [ ] Server running stable on port 5000
- [ ] Client running stable on port 5173
- [ ] MongoDB connection stable

---

## 🔐 Security Recommendations

### **For Production:**

1. **Change Default Credentials:**
   - Use strong, unique passwords
   - Enable 2FA if possible

2. **Environment Variables:**
   - Keep `.env` file secure
   - Never commit to Git
   - Use different credentials for production

3. **Database:**
   - Enable MongoDB Atlas IP whitelist
   - Use strong database password
   - Regular backups

4. **Server:**
   - Use HTTPS in production
   - Enable CORS properly
   - Set up rate limiting
   - Add authentication middleware

5. **Twilio Security:**
   - Rotate API keys periodically
   - Monitor usage for anomalies
   - Set up spending limits

---

## 📞 System URLs

### **Patient URLs:**
- Home: `http://localhost:5173/`
- Signup: `http://localhost:5173/patient/signup`
- Login: `http://localhost:5173/patient/login`
- Dashboard: `http://localhost:5173/patient/dashboard`

### **Doctor URLs:**
- Signup: `http://localhost:5173/doctor/signup`
- Login: `http://localhost:5173/doctor/login`
- Dashboard: `http://localhost:5173/doctor/dashboard`

### **Admin URLs:**
- Signup: `http://localhost:5173/admin/signup`
- Login: `http://localhost:5173/admin/login`
- Dashboard: `http://localhost:5173/admin/dashboard`

### **Testing:**
- Test Notifications: `http://localhost:5000/test-notifications.html`

---

## 🆘 Troubleshooting

### **Issue: "Database is empty"**
**Solution:** This is expected! Create accounts using the signup pages.

### **Issue: "Patient Locations shows no data"**
**Solution:** 
1. Create appointments with "scheduled" or "waiting" status
2. Patients need to enable location tracking
3. Only shows patients within next 5 tokens

### **Issue: "Reports showing empty"**
**Solution:** Create appointments first, then reports will have data.

### **Issue: "SMS not sending"**
**Solution:** 
1. Check Twilio credentials in `.env`
2. Verify phone numbers are in E.164 format (+1234567890)
3. Check Twilio dashboard for errors
4. Test at: `http://localhost:5000/test-notifications.html`

### **Issue: "Email not sending"**
**Solution:**
1. Check Gmail credentials in `.env`
2. Enable "Less secure apps" or use App Password
3. Test at: `http://localhost:5000/test-notifications.html`

---

## 🚀 Quick Start Commands

### **Recreate Test Data (if needed):**
```bash
cd d:\SQM3\server
node create-test-data.js
```

### **Clear All Data Again:**
```bash
cd d:\SQM3\server
node clear-all-data.js
```

### **Create Test Appointments:**
```bash
cd d:\SQM3\server
node create-test-appointments.js
```

### **Start Server:**
```bash
cd d:\SQM3\server
node server.js
```

### **Start Client:**
```bash
cd d:\SQM3\client
npm run dev
```

---

## 📈 Next Steps After Setup

1. **Monitor System:**
   - Check admin dashboard regularly
   - Monitor queue status
   - Review reports weekly

2. **Train Staff:**
   - Show doctors how to use their dashboard
   - Teach reception how to manage appointments
   - Guide patients on mobile app usage

3. **Collect Feedback:**
   - Get user feedback
   - Track system performance
   - Identify improvement areas

4. **Scale:**
   - Add more doctors as needed
   - Expand to multiple departments
   - Consider mobile app development

---

## ✅ You're All Set!

Your Smart Queue Management System is ready for production use! 🎉

**Start by creating your admin account:**
👉 **http://localhost:5173/admin/signup**

Then follow Steps 2-4 above to complete the setup.

---

**Need Help?**
- Check documentation in project folder
- Review API endpoints: `/API_DOCUMENTATION.md`
- Check implementation guide: `/FEATURES_IMPLEMENTATION_GUIDE.md`

**Good luck with your production deployment!** 🚀
