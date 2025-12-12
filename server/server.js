const express = require('express');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const http = require('http');
const { Server } = require('socket.io');

// Load environment variables from .env file
dotenv.config({ path: path.join(__dirname, '.env') });

// Import cron jobs
const appointmentReminderJob = require('./jobs/appointmentReminderJob');
const locationCheckJob = require('./jobs/locationCheckJob');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: ["http://localhost:5176", "http://localhost:5173"],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true
  },
  transports: ['websocket', 'polling'],
  allowEIO3: true
});

const port = process.env.PORT || 5000;

// Middleware
// Enhanced CORS configuration to allow local HTML files
app.use(cors({
  origin: '*', // Allow all origins including file:// protocol
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

// Handle preflight requests
app.options('*', cors());

app.use(express.json());

// Database connection
const uri = process.env.MONGO_URI;
mongoose.connect(uri)
  .then(() => {
    console.log("✅ MongoDB database connection established successfully");
  })
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err.message);
    console.error("Please check your MONGO_URI in the .env file and ensure:");
    console.error("1. Your IP is whitelisted in MongoDB Atlas");
    console.error("2. Your database username and password are correct");
    console.error("3. You have waited 1-2 minutes after whitelisting your IP");
  });

const connection = mongoose.connection;
connection.on('error', (err) => {
  console.error("MongoDB connection error:", err);
});

// Import routes
const adminAuthRoutes = require('./routes/adminAuth');
const doctorAuthRoutes = require('./routes/doctorAuth');
const patientAuthRoutes = require('./routes/patientAuth');
const appointmentRoutes = require('./routes/appointments');
const locationTrackingRoutes = require('./routes/locationTracking');
const locationCheckRoutes = require('./routes/locationCheck');
const tokenManagementRoutes = require('./routes/tokenManagement');
const adminLocationRoutes = require('./routes/adminLocation');
const adminMessagesRoutes = require('./routes/adminMessages');
const testNotificationRoutes = require('./routes/testNotifications');
const adminStatisticsRoutes = require('./routes/adminStatistics');
const reportsRoutes = require('./routes/reports');
const prescriptionRoutes = require('./routes/prescriptions');
const chatbotRoutes = require('./routes/chatbot');
const routingRoutes = require('./routes/routing');

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('🔌 Client connected:', socket.id);

  // Patient joins their room
  socket.on('join-patient-room', (patientId) => {
    socket.join(`patient-${patientId}`);
    console.log(`Patient ${patientId} joined their room`);
  });

  // Doctor joins their room
  socket.on('join-doctor-room', (doctorId) => {
    socket.join(`doctor-${doctorId}`);
    console.log(`Doctor ${doctorId} joined their room`);
  });

  // Patient location update
  socket.on('update-location', (data) => {
    const { patientId, appointmentId, latitude, longitude } = data;
    // Broadcast to doctor
    if (data.doctorId) {
      io.to(`doctor-${data.doctorId}`).emit('patient-location-update', {
        patientId,
        appointmentId,
        latitude,
        longitude,
        timestamp: new Date()
      });
    }
  });

  socket.on('disconnect', () => {
    console.log('🔌 Client disconnected:', socket.id);
  });
});

// Make io available to routes
app.set('io', io);

// Serve static files from public directory
app.use(express.static('public'));

// Routes
app.get('/', (req, res) => {
    res.json({ message: 'Smart Queue Token Management System API' });
});

app.use('/api/admin/auth', adminAuthRoutes);
app.use('/api/doctor/auth', doctorAuthRoutes);
app.use('/api/doctors', doctorAuthRoutes); // Public doctor list endpoint
app.use('/api/patient/auth', patientAuthRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/location', locationTrackingRoutes);
app.use('/api/location-check', locationCheckRoutes);
app.use('/api/admin/tokens', tokenManagementRoutes);
app.use('/api/admin', adminLocationRoutes);
app.use('/api/admin', adminMessagesRoutes);
app.use('/api/admin', adminStatisticsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/prescriptions', prescriptionRoutes);
app.use('/api/test-notifications', testNotificationRoutes);
app.use('/api/chatbot', chatbotRoutes);
app.use('/api/routing', routingRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!', error: err.message });
});

server.listen(port, () => {
    console.log(`🚀 Server is running on port: ${port}`);
    console.log(`🔌 Socket.IO is ready for real-time communication`);
    
    // Start cron jobs
    console.log('📅 Starting scheduled jobs...');
    appointmentReminderJob.start();
    locationCheckJob.start();
});

module.exports = { app, io };
