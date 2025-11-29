# Smart Queue Token Management System

A comprehensive web-based Smart Queue Token Management System designed for general hospitals to streamline appointment scheduling, patient queue management, and doctor availability tracking.

## 🌟 Features

### Core Functionalities

- **Role-Based Authentication**: Separate login/signup for Admin, Doctor, and Patient
- **Smart Appointment Booking**: Automatic token generation with estimated waiting time
- **Real-Time Queue Management**: Live queue status updates across all dashboards
- **Doctor Availability Management**: Doctors can update their schedules dynamically
- **Patient Tracking**: GPS-based location tracking (ready for integration)
- **Multi-Language Support**: Ready for Google Translate API integration
- **Notification System**: SMS/Email notifications (Twilio API integration ready)
- **Admin Dashboard**: Analytics and reports generation
- **Security**: JWT-based authentication with bcrypt password hashing

### User Roles

1. **Admin**
   - Manage hospital data, doctors, and patient profiles
   - Monitor real-time queues for all departments
   - Generate analytical reports (daily, weekly, monthly)

2. **Doctor**
   - Manage personal availability schedule
   - View and control patient queue
   - Update patient status (Waiting → In Progress → Completed)
   - Skip or reschedule tokens

3. **Patient**
   - Register and book appointments with preferred doctors
   - Receive automatic token numbers
   - Track live queue progress
   - Update personal details and manage appointments

## 🛠️ Technology Stack

### Frontend
- **React 18** with **Vite**
- **React Router** for navigation
- **Tailwind CSS** for styling
- **Axios** for API calls

### Backend
- **Node.js** with **Express.js**
- **MongoDB** with **Mongoose** ODM
- **JWT** for authentication
- **Bcrypt.js** for password hashing

### APIs (Ready for Integration)
- Google Maps API (Patient location tracking)
- Google Translate API (Multi-language support)
- Twilio API (SMS/Email notifications)

## 📁 Project Structure

```
SQM3/
├── client/                 # React frontend
│   ├── src/
│   │   ├── pages/
│   │   │   ├── auth/      # Login/Signup pages
│   │   │   ├── dashboards/ # Role-based dashboards
│   │   │   └── Home.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   └── vite.config.js
├── server/                 # Node.js backend
│   ├── models/            # MongoDB models
│   │   ├── Admin.js
│   │   ├── Doctor.js
│   │   ├── Patient.js
│   │   └── Appointment.js
│   ├── routes/            # API routes
│   │   ├── adminAuth.js
│   │   ├── doctorAuth.js
│   │   ├── patientAuth.js
│   │   └── appointments.js
│   ├── middleware/        # Auth middleware
│   │   └── auth.js
│   ├── server.js          # Main server file
│   ├── .env               # Environment variables
│   └── package.json
├── package.json           # Root package.json
└── README.md
```

## 🚀 Installation & Setup

### Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or MongoDB Atlas)
- npm or yarn

### Step 1: Clone the repository

```bash
cd SQM3
```

### Step 2: Install dependencies

Install all dependencies for both client and server:

**PowerShell (Windows):**
```powershell
npm install
cd server; npm install
cd ..\client; npm install
cd ..
```

**Bash/Terminal (Mac/Linux):**
```bash
npm install
cd server && npm install
cd ../client && npm install
cd ..
```

**Or use the startup script (Windows):**
```powershell
.\start.ps1
# or
.\start.bat
```

### Step 3: Configure Environment Variables

Create a `.env` file in the `server` directory with the following variables:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/smart-queue-management
JWT_SECRET=your_jwt_secret_key_here
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=your_twilio_phone_number
GOOGLE_MAPS_API_KEY=your_google_maps_api_key
GOOGLE_TRANSLATE_API_KEY=your_google_translate_api_key
```

**Note**: Replace the placeholder values with your actual credentials.

### Step 4: Start MongoDB

Make sure MongoDB is running on your system:

```bash
# If using local MongoDB
mongod
```

Or use MongoDB Atlas (cloud) and update the `MONGO_URI` in `.env`

### Step 5: Run the Application

#### Easy Start (Windows)

**Using PowerShell script:**
```powershell
.\start.ps1
```

**Using Batch script:**
```powershell
.\start.bat
```

#### Manual Start

**Development Mode (Recommended) - Run both servers:**
```powershell
npm run dev
```

This will start:
- Backend server on `http://localhost:5000`
- Frontend development server on `http://localhost:3000`

#### Run Separately

**Backend only:**
```powershell
npm run server
```

**Frontend only:**
```powershell
npm run client
```

**Production:**
```powershell
npm start
```

## 📡 API Endpoints

### Authentication

#### Admin
- `POST /api/admin/auth/signup` - Admin registration
- `POST /api/admin/auth/login` - Admin login

#### Doctor
- `POST /api/doctor/auth/signup` - Doctor registration
- `POST /api/doctor/auth/login` - Doctor login
- `GET /api/doctor/auth` - Get all doctors

#### Patient
- `POST /api/patient/auth/signup` - Patient registration
- `POST /api/patient/auth/login` - Patient login

### Appointments

- `POST /api/appointments` - Create new appointment (Patient)
- `GET /api/appointments/my-appointments` - Get patient's appointments (Patient)
- `GET /api/appointments/doctor-queue` - Get doctor's queue (Doctor)
- `PATCH /api/appointments/:id/status` - Update appointment status (Doctor)
- `GET /api/appointments/all` - Get all appointments (Admin)

## 🔐 Authentication

The system uses JWT (JSON Web Tokens) for authentication:

1. Users login/signup through their respective endpoints
2. Server returns a JWT token
3. Client stores the token (localStorage/sessionStorage)
4. Token is sent in the Authorization header for protected routes
5. Server validates the token and authorizes access based on user role

## 🎨 Frontend Routes

- `/` - Home page with role selection
- `/admin/login` - Admin login
- `/admin/signup` - Admin signup
- `/admin/dashboard` - Admin dashboard
- `/doctor/login` - Doctor login
- `/doctor/signup` - Doctor signup
- `/doctor/dashboard` - Doctor dashboard
- `/patient/login` - Patient login
- `/patient/signup` - Patient signup
- `/patient/dashboard` - Patient dashboard

## 🔮 Future Enhancements

- [ ] Google Maps integration for patient location tracking
- [ ] Google Translate API for multi-language support
- [ ] Twilio integration for SMS/Email notifications
- [ ] Voice input functionality
- [ ] Real-time WebSocket connections for live queue updates
- [ ] Mobile application (React Native/Flutter)
- [ ] Analytics dashboard with charts and graphs
- [ ] Export reports in PDF/Excel format
- [ ] Doctor performance metrics
- [ ] No-show tracking and penalties
- [ ] Prescription management
- [ ] Medical history records

## 📊 Database Schema

### Models

1. **Admin**: username, email, password, hospitalCode, role
2. **Doctor**: name, specialization, experience, contact, email, availableDays, password, role, status
3. **Patient**: name, age, gender, place, phone, email, password, role
4. **Appointment**: patient, doctor, tokenNumber, date, timeSlot, description, status, queuePosition, estimatedWaitTime

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the ISC License.

## 👨‍💻 Development Team

Developed as a final year project for Smart Queue Token Management System.

## 📞 Support

For any queries or support, please contact the development team.

---

**Note**: This is a development version. For production deployment, ensure proper security measures, environment variable management, and database backups are in place.
