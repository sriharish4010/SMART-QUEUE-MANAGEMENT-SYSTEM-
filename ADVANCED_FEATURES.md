# 🚀 Advanced Features Documentation

## Overview

This document describes the advanced real-time tracking and notification features implemented in the Smart Queue Management System.

## ✨ Implemented Features

### 1. 📍 Live Patient Location Tracking (Google Maps Integration)

**Description:** Real-time GPS tracking of patients traveling to the hospital.

**Features:**
- Continuous location monitoring using browser's Geolocation API
- Integration with Google Maps Distance Matrix API for accurate travel time
- Proximity detection when patient reaches hospital premises (500m radius)
- Visual distance and ETA display
- Start/Pause tracking controls

**How it works:**
1. Patient enables location tracking from their dashboard
2. System updates location every 30 seconds or when moved 50+ meters
3. Backend calculates distance to hospital and estimated arrival time
4. When patient enters hospital radius, automatic notification sent to doctor

**Implementation Files:**
- Backend: `server/services/locationService.js`
- Backend Route: `server/routes/locationTracking.js`
- Frontend Component: `client/src/components/LocationTracker.jsx`

### 2. 🔔 Real-Time Notifications (Socket.IO)

**Description:** Instant push notifications for doctors and patients.

**Features:**
- WebSocket-based real-time communication
- Persistent notification bell with dropdown
- Audio alerts for urgent notifications
- Patient arrival alerts for doctors
- Queue position updates for patients
- "Your Turn" notifications with visual/audio alerts

**Notification Types:**
- **For Doctors:**
  - Patient arrival notifications when reaching hospital
  - Real-time location updates
  
- **For Patients:**
  - Queue position updates
  - "Your Turn" notification when doctor is ready
  - Appointment reminders

**Implementation Files:**
- Backend: `server/server.js` (Socket.IO setup)
- Frontend Context: `client/src/context/SocketContext.jsx`
- Frontend Component: `client/src/components/NotificationBell.jsx`

### 3. 📧 SMS & Email Alerts (Twilio + Nodemailer)

**Description:** Automated SMS and email notifications for appointments.

**Features:**
- Appointment reminder emails (24 hours before)
- SMS alerts for queue updates
- "Your Turn" SMS/Email when consultation starts
- Doctor notification emails when patient arrives
- Beautiful HTML email templates
- Fallback demo mode if APIs not configured

**Notification Events:**
- Appointment booked ✅
- Appointment reminder (24h before) ⏰
- Patient near hospital 🚗
- Queue position updates 📍
- Your turn! 🎉
- Appointment completed ✓

**Implementation Files:**
- Backend Service: `server/services/notificationService.js`
- API Routes: `server/routes/locationTracking.js`

### 4. ⏱️ Intelligent Queue Management

**Features:**
- Auto-calculated estimated wait times
- Real-time queue position tracking
- "People ahead of you" counter
- Dynamic time estimates (15 min per patient)
- Visual queue status indicators

## 🔧 Setup Instructions

### Prerequisites

```bash
npm install twilio nodemailer @googlemaps/google-maps-services-js socket.io socket.io-client
```

### Environment Variables

Create `.env` file in `server` directory:

```env
# Twilio (SMS Notifications)
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+1234567890

# Email (Gmail recommended)
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_gmail_app_password

# Google Maps API
GOOGLE_MAPS_API_KEY=your_api_key

# Hospital Location
HOSPITAL_LAT=40.7128
HOSPITAL_LNG=-74.0060
HOSPITAL_RADIUS=500
```

### Getting API Keys

#### 1. Twilio (SMS)
1. Sign up at https://www.twilio.com
2. Get Account SID, Auth Token, and Phone Number from Console
3. Add to `.env` file

#### 2. Gmail App Password
1. Enable 2-Factor Authentication on Gmail
2. Go to https://myaccount.google.com/apppasswords
3. Generate app password
4. Use this password (not your regular Gmail password)

#### 3. Google Maps API
1. Go to https://console.cloud.google.com/
2. Create project
3. Enable "Distance Matrix API" and "Geocoding API"
4. Create API key under "Credentials"
5. Add to `.env` file

## 📱 User Guide

### For Patients

**Enabling Location Tracking:**
1. Go to Patient Dashboard
2. You'll see "Live Location Tracking" section
3. Click "Start Tracking" button
4. Allow browser location permission
5. System will automatically:
   - Track your journey to hospital
   - Calculate distance and ETA
   - Notify doctor when you arrive
   - Send queue position updates

**Receiving Notifications:**
1. Click bell icon (🔔) in header
2. See all real-time updates
3. Get audio alert when it's your turn
4. Receive SMS/Email for important events

### For Doctors

**Patient Arrival Notifications:**
1. Automatic email when patient reaches hospital
2. Real-time notification popup
3. See patient name, token number, and status
4. No action needed - fully automatic

**Viewing Notifications:**
1. Click bell icon in header
2. See all patient arrivals and updates
3. Click to dismiss individual notifications
4. "Clear All" to remove all at once

## 🎯 Features in Action

### Scenario: Patient Journey

1. **Booking (T-24 hours)**
   - ✅ Booking confirmation email sent
   - ✅ SMS confirmation sent

2. **Reminder (T-24 hours before appointment)**
   - 📧 Reminder email with appointment details
   - 📱 SMS reminder sent

3. **Day of Appointment**
   - 📍 Patient enables location tracking
   - 🚗 System tracks journey in real-time
   - ⏱️ Shows distance and ETA

4. **Approaching Hospital (Within 500m)**
   - 🏥 "You're near the hospital!" message
   - 📧 Doctor receives arrival email
   - 🔔 Doctor gets real-time notification

5. **In Queue**
   - 📊 Live queue position displayed
   - 👥 "X people ahead of you" counter
   - ⏰ Estimated wait time shown

6. **Almost Your Turn (1-3 people ahead)**
   - 📱 Queue alert SMS sent
   - 🔔 "Be ready" notification

7. **Your Turn!**
   - 🎉 "IT'S YOUR TURN!" notification
   - 📧 Email with large alert
   - 📱 SMS notification
   - 🔊 Audio alert plays
   - 🟦 Dashboard highlights in blue

## 🛠️ Technical Architecture

### Real-Time Communication Flow

```
Patient Browser
    ↓ (WebSocket)
Socket.IO Server
    ↓ (Events)
Doctor Browser
```

### Location Tracking Flow

```
Patient GPS → Browser Geolocation API
    ↓
Backend Location Service
    ↓
Google Maps API (Distance/Travel Time)
    ↓
Proximity Check (500m radius)
    ↓ (if near)
Notification Service → Twilio/Email
    ↓
Doctor Dashboard (Real-time update)
```

### Notification Pipeline

```
Event Trigger → Notification Service
    ↓
├── SMS (Twilio)
├── Email (Nodemailer)
└── Push (Socket.IO)
    ↓
User Dashboard
```

## 🔍 API Endpoints

### Location Tracking

```
POST /api/location/update-location
Body: { appointmentId, latitude, longitude }
Returns: { proximity, travelTime, notified }

POST /api/location/travel-time
Body: { latitude, longitude }
Returns: { travelTime, currentAddress }
```

### Notifications

```
POST /api/location/send-reminder/:appointmentId
Sends appointment reminder SMS/Email

POST /api/location/notify-your-turn/:appointmentId
Sends "Your Turn" notification

POST /api/location/queue-alert/:appointmentId
Body: { position }
Sends queue position update
```

## 🎨 UI Components

### LocationTracker Component
- Real-time location display
- Distance/ETA cards
- Tracking control buttons
- Status indicators

### NotificationBell Component
- Dropdown notification list
- Unread count badge
- Clear all functionality
- Timestamp display

### Socket Integration
- Auto-reconnect on disconnect
- Room-based broadcasting
- Event listeners for all notification types

## 📊 Demo Mode

System works in demo mode without API keys:

- **Twilio SMS:** Logs to console instead
- **Email:** Logs to console instead  
- **Google Maps:** Uses haversine formula for distance calculation
- **All UI features:** Work normally

## 🔐 Security Considerations

1. **Environment Variables:** Never commit `.env` to git
2. **API Keys:** Store securely, rotate regularly
3. **Location Data:** Only tracked during active appointments
4. **WebSocket:** CORS configured for localhost:5176
5. **Email:** Use app-specific passwords, not main password

## 🚀 Performance Optimizations

1. **Location Updates:** Throttled to 30 seconds minimum
2. **Socket Events:** Room-based to reduce broadcast
3. **Notifications:** In-memory storage (max 50)
4. **API Calls:** Cached for 30 seconds

## 📝 Future Enhancements

- [ ] Push notifications for mobile apps
- [ ] WhatsApp integration
- [ ] Route optimization suggestions
- [ ] Traffic-aware ETAs
- [ ] Multi-language support
- [ ] Notification preferences
- [ ] Historical tracking data
- [ ] Analytics dashboard

## 🐛 Troubleshooting

### Location Not Working
- Check browser permissions
- Ensure HTTPS (or localhost)
- Check console for errors

### Notifications Not Received
- Verify Socket.IO connection
- Check API keys in `.env`
- Verify email/phone numbers

### SMS Not Sending
- Check Twilio account balance
- Verify phone number format (+country code)
- Check Twilio console logs

### Email Not Sending
- Verify Gmail app password
- Check "Less secure app access" (if using regular password)
- Review email logs

## 📞 Support

For issues or questions:
- Check console logs (F12)
- Review server logs
- Verify environment variables
- Test in demo mode first

---

**Built with ❤️ using:**
- Socket.IO for real-time communication
- Twilio for SMS
- Nodemailer for email
- Google Maps API for location
- React for frontend
- Node.js/Express for backend
