# 🚀 Quick Start - Smart Queue Token Management System

## ⚡ 5-Minute Setup

Follow these steps to get the application running on your local machine in 5 minutes!

---

## Step 1: Install Node.js (if not installed)

Download and install Node.js from: https://nodejs.org/ (v14 or higher)

Verify installation:
```bash
node --version
npm --version
```

---

## Step 2: Install MongoDB (Choose one option)

### Option A: MongoDB Atlas (Cloud - Recommended for beginners)

1. Go to https://www.mongodb.com/cloud/atlas
2. Create a free account
3. Create a free cluster
4. Create a database user
5. Whitelist IP: `0.0.0.0/0` (allow all)
6. Get connection string (looks like: `mongodb+srv://username:password@cluster.mongodb.net/`)

### Option B: Local MongoDB

1. Download from: https://www.mongodb.com/try/download/community
2. Install MongoDB
3. Start MongoDB service
4. Connection string: `mongodb://localhost:27017/smart-queue-management`

---

## Step 3: Configure Environment

1. Open `server/.env` file
2. Update `MONGO_URI` with your connection string:
   - For Atlas: `mongodb+srv://username:password@cluster.mongodb.net/smart-queue`
   - For Local: `mongodb://localhost:27017/smart-queue-management`
3. Change `JWT_SECRET` to any random string (e.g., `mySecretKey12345`)

---

## Step 4: Install Dependencies

Open terminal in project root (`SQM3`) and run:

```bash
npm install
cd server
npm install
cd ../client
npm install
cd ..
```

This installs all required packages for the entire application.

---

## Step 5: Start the Application

From the root directory (`SQM3`), run:

```bash
npm run dev
```

**This will start:**
- ✅ Backend server on http://localhost:5000
- ✅ Frontend app on http://localhost:3000

---

## Step 6: Access the Application

Open your browser and go to: **http://localhost:3000**

You should see the landing page with three role options:
- 🔴 Admin
- 🟢 Doctor  
- 🔵 Patient

---

## Step 7: Create Test Accounts

### Create an Admin Account

1. Click "Admin" → "Sign Up"
2. Fill in the form:
   - Username: `admin`
   - Email: `admin@hospital.com`
   - Hospital Code: `HOSP001`
   - Password: `admin123`
3. Click "Sign Up"
4. You'll be redirected to login page
5. Login with your credentials

### Create a Doctor Account

1. Go back to home page
2. Click "Doctor" → "Sign Up"
3. Fill in the form:
   - Name: `Dr. John Smith`
   - Specialization: `Cardiology`
   - Experience: `10`
   - Contact: `1234567890`
   - Email: `doctor@hospital.com`
   - Select available days
   - Password: `doctor123`
4. Click "Sign Up" and then login

### Create a Patient Account

1. Go back to home page
2. Click "Patient" → "Sign Up"
3. Fill in the form:
   - Name: `John Doe`
   - Age: `35`
   - Gender: `Male`
   - Place: `New York`
   - Phone: `9876543210`
   - Email: `patient@example.com`
   - Password: `patient123`
4. Click "Sign Up" and then login

---

## Step 8: Test the Features

### As Patient:
1. Login to patient dashboard
2. Click "Book Appointment"
3. Select doctor, date, and time slot
4. Submit booking
5. You'll receive a token number (e.g., T001)
6. View your appointment in "My Appointments"

### As Doctor:
1. Login to doctor dashboard
2. View patient queue
3. Click "Start" to begin consultation
4. Click "Complete" when done
5. Or click "Skip" to move patient to end

### As Admin:
1. Login to admin dashboard
2. View overall statistics
3. See all doctors and patients
4. Monitor active queues
5. Generate reports

---

## 🎉 You're All Set!

The application is now running successfully!

---

## 🆘 Troubleshooting

### MongoDB Connection Error

**Error:** `MongooseServerSelectionError: connect ECONNREFUSED`

**Solution:**
- If using MongoDB Atlas: Check your connection string and IP whitelist
- If using local MongoDB: Make sure MongoDB service is running
  ```bash
  # Windows
  net start MongoDB
  
  # Mac/Linux
  sudo systemctl start mongod
  ```

### Port Already in Use

**Error:** `Port 5000 is already in use`

**Solution:**
- Kill the process using port 5000
  ```bash
  # Windows
  netstat -ano | findstr :5000
  taskkill /PID <PID> /F
  
  # Mac/Linux
  lsof -i :5000
  kill -9 <PID>
  ```
- Or change port in `server/.env`: `PORT=5001`

### Module Not Found

**Error:** `Cannot find module 'express'`

**Solution:**
```bash
cd server
npm install
cd ../client
npm install
```

### Cannot Access Application

**Issue:** Browser shows "Can't reach this page"

**Solution:**
- Check if both servers are running
- Backend should show: `Server is running on port: 5000`
- Frontend should show: `Local: http://localhost:3000`
- Try clearing browser cache or use incognito mode

---

## 📱 Test Credentials Summary

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@hospital.com | admin123 |
| Doctor | doctor@hospital.com | doctor123 |
| Patient | patient@example.com | patient123 |

---

## 🔄 Restarting the Application

If you close the terminal or restart your computer:

1. Navigate to project directory: `cd SQM3`
2. Run: `npm run dev`
3. Wait for both servers to start
4. Open browser: http://localhost:3000

---

## 🛑 Stopping the Application

Press `Ctrl + C` in the terminal where the app is running.

---

## 📚 Next Steps

- Read [README.md](README.md) for full documentation
- Check [API_DOCUMENTATION.md](API_DOCUMENTATION.md) for API details
- Review [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md) for features overview
- See [DEPLOYMENT.md](DEPLOYMENT.md) for production deployment

---

## 💡 Tips

- Keep MongoDB running in the background
- Don't close the terminal while using the app
- Use Chrome DevTools (F12) to debug issues
- Check browser console for errors
- Check terminal for server logs

---

## 🎯 Common First-Time Tasks

1. ✅ Create accounts for all three roles
2. ✅ Book an appointment as patient
3. ✅ Manage queue as doctor
4. ✅ View statistics as admin
5. ✅ Update doctor availability
6. ✅ Track appointment status
7. ✅ Test cancel/reschedule

---

## 🤝 Need Help?

- Check documentation files
- Review error messages carefully
- Verify MongoDB is running
- Ensure all dependencies are installed
- Check if ports 3000 and 5000 are free

---

**Happy Testing! 🚀**

The Smart Queue Token Management System is ready to use!
