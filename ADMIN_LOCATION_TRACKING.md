# 📍 Admin Location Tracking Feature

## Overview
The **Admin Location Tracking** feature allows administrators to monitor GPS locations of patients who are within the **next 5 tokens** in the queue. This provides real-time visibility of patient arrival status and helps optimize hospital operations.

---

## 🎯 Feature Highlights

### Real-Time Monitoring
- Track patients within next 5 positions in each doctor's queue
- Auto-refresh every 10 seconds
- Live distance and ETA calculations
- Color-coded status indicators

### Visual Status System
- 🟢 **Green** - Patient arrived at hospital (<500m)
- 🟠 **Orange** - Very near hospital (500m-1km)
- 🔵 **Blue** - Approaching hospital (1km-5km)
- ⚪ **Gray** - En route (>5km)

### Key Information Displayed
- Token number and queue position
- Patient name and contact details
- Doctor name and specialization
- Appointment date and time
- Real-time distance from hospital
- Estimated time of arrival (ETA)
- GPS coordinates and accuracy
- Last location update timestamp
- Tracking status (active/inactive)

---

## 🚀 How to Access

### For Administrators:
1. **Login** to Admin Dashboard
   - URL: `http://localhost:5176/admin/login`
   - Credentials: `admin@hospital.com` / `admin123`

2. **Navigate to Location Tab**
   - Click on **"📍 Patient Locations"** tab in the dashboard
   - View all active patients with location tracking

3. **Monitor Real-Time Updates**
   - The display auto-refreshes every 10 seconds
   - No manual refresh needed
   - Watch patients move closer to hospital in real-time

---

## 📊 API Endpoints

### 1. Get Active Patient Locations
```http
GET /api/admin/active-patient-locations
Authorization: Bearer <admin-token>
```

**Response Example:**
```json
{
  "message": "Active patient locations retrieved successfully",
  "count": 3,
  "patients": [
    {
      "appointmentId": "65f1234567890abcdef12345",
      "patientId": "65f1234567890abcdef12346",
      "patientName": "John Doe",
      "patientPhone": "+1234567890",
      "patientEmail": "john@example.com",
      "doctorId": "65f1234567890abcdef12347",
      "doctorName": "Dr. Smith",
      "doctorSpecialization": "Cardiology",
      "tokenNumber": 101,
      "queuePosition": 1,
      "appointmentDate": "2025-11-12T10:00:00.000Z",
      "status": "scheduled",
      "location": {
        "latitude": 13.0850,
        "longitude": 80.2750,
        "accuracy": 15,
        "distance": 750,
        "eta": 5,
        "lastUpdate": "2025-11-12T09:45:00.000Z",
        "trackingEnabled": true
      }
    }
  ]
}
```

### 2. Get Specific Patient Location
```http
GET /api/admin/patient-location/:patientId
Authorization: Bearer <admin-token>
```

**Response Example:**
```json
{
  "message": "Patient location retrieved successfully",
  "location": {
    "latitude": 13.0850,
    "longitude": 80.2750,
    "accuracy": 15,
    "distance": 750,
    "eta": 5,
    "lastUpdate": "2025-11-12T09:45:00.000Z",
    "trackingEnabled": true,
    "isNearHospital": false
  }
}
```

### 3. Get Location Statistics
```http
GET /api/admin/location-statistics
Authorization: Bearer <admin-token>
```

**Response Example:**
```json
{
  "message": "Location statistics retrieved successfully",
  "statistics": {
    "totalActiveAppointments": 15,
    "patientsWithTracking": 8,
    "patientsNearHospital": 2,
    "patientsEnRoute": 6,
    "averageDistance": 2450,
    "averageETA": 12
  }
}
```

---

## 🔧 Technical Implementation

### Backend Components

#### 1. Admin Location Route
**File:** `server/routes/adminLocation.js`

**Key Functions:**
- `GET /active-patient-locations` - Fetches next 5 patients per doctor with locations
- `GET /patient-location/:patientId` - Gets specific patient's location
- `GET /location-statistics` - Provides aggregated statistics

**Algorithm:**
```javascript
1. Fetch all scheduled appointments
2. Group by doctor
3. Sort by appointment date and token number
4. Take first 5 from each doctor's queue
5. Retrieve location data from locationService
6. Calculate distance and ETA
7. Sort by queue position and proximity
8. Return enriched patient data
```

#### 2. Location Service Integration
**File:** `server/services/locationService.js`

**Reused Functions:**
- `getPatientLocation(patientId)` - Retrieves stored location
- `calculateDistance(lat, lng)` - Haversine distance calculation
- `isPatientNearHospital(lat, lng)` - 500m proximity check

#### 3. Server Integration
**File:** `server/server.js`

**Added Routes:**
```javascript
const adminLocationRoutes = require('./routes/adminLocation');
app.use('/api/admin', adminLocationRoutes);
```

---

### Frontend Components

#### 1. AdminLocationMap Component
**File:** `client/src/components/AdminLocationMap.jsx`

**Features:**
- Grid-based card layout
- Auto-refresh every 10 seconds
- Color-coded status indicators
- Responsive design
- Loading and error states
- Empty state messaging

**Component Structure:**
```jsx
<AdminLocationMap>
  ├── <MapHeader>
  │   ├── Title
  │   └── Subtitle (refresh info)
  ├── <LocationGrid>
  │   └── <LocationCard> (for each patient)
  │       ├── <CardHeader>
  │       │   ├── Token Badge (colored)
  │       │   └── Position Badge
  │       ├── <PatientInfo>
  │       │   ├── Name
  │       │   ├── Doctor
  │       │   └── Appointment Time
  │       ├── <LocationStatus>
  │       │   └── Status Indicator
  │       ├── <LocationDetails>
  │       │   ├── Distance
  │       │   ├── ETA
  │       │   ├── Accuracy
  │       │   ├── Last Update
  │       │   └── Tracking Status
  │       └── <Coordinates>
  └── <LoadingSpinner> or <ErrorMessage> or <EmptyState>
```

#### 2. Admin Dashboard Integration
**File:** `client/src/pages/dashboards/AdminDashboard.jsx`

**Changes:**
- Added "📍 Patient Locations" tab
- Imported AdminLocationMap component
- Added tab handler for locations view

---

## 📱 User Interface

### Location Card Layout

```
┌─────────────────────────────────────────┐
│ Token #101        Position: 1           │
├─────────────────────────────────────────┤
│ John Doe                                │
│ 👨‍⚕️ Dr. Smith - Cardiology              │
│ 🕐 Nov 12, 2025, 10:00 AM               │
├─────────────────────────────────────────┤
│        🟠 Very near hospital            │
├─────────────────────────────────────────┤
│ 📏 Distance:     750m                   │
│ ⏱️ ETA:          5 min                  │
│ 🎯 Accuracy:     ±15m                   │
│ 🕐 Last Update:  9:45 AM                │
│ ✅ Live tracking active                 │
├─────────────────────────────────────────┤
│ 📍 13.085000, 80.275000                 │
└─────────────────────────────────────────┘
```

### Status Color Coding

| Distance    | Color  | Status Text              | Indicator |
|-------------|--------|--------------------------|-----------|
| < 500m      | Green  | Arrived at hospital      | 🟢        |
| 500m - 1km  | Orange | Very near hospital       | 🟠        |
| 1km - 5km   | Blue   | Approaching hospital     | 🔵        |
| > 5km       | Gray   | En route                 | ⚪        |
| No location | Gray   | Location unavailable     | ⚪        |

---

## 🎮 Usage Scenarios

### Scenario 1: Morning Rush
**Situation:** 10 patients scheduled for Dr. Smith between 9-11 AM

**Admin View:**
- Shows next 5 patients (positions 1-5)
- Patient #1: 200m away, ETA 2 min (🟢 Arrived)
- Patient #2: 3km away, ETA 15 min (🔵 Approaching)
- Patient #3: Not tracking yet (⚪ Location unavailable)
- Patient #4: 800m away, ETA 6 min (🟠 Very near)
- Patient #5: 10km away, ETA 25 min (⚪ En route)

**Admin Action:**
- Prepare for Patient #1 arrival
- Notify doctor that Patient #1 is at premises
- Monitor Patient #2 approaching

---

### Scenario 2: Multiple Doctors
**Situation:** 5 doctors with active queues

**Admin View:**
- Shows up to 25 patients (5 per doctor)
- Grouped by doctor specialization
- Sorted by queue position
- Color-coded priority (closest patients first)

**Admin Benefits:**
- Optimize room allocation
- Prepare reception for arrivals
- Coordinate with multiple departments

---

### Scenario 3: Late Patient
**Situation:** Patient is Token #3 but still 20km away

**Admin View:**
- Card shows: Position 3, Distance 20km, ETA 45 min
- Status: ⚪ En route
- Token #1 and #2 already arrived

**Admin Action:**
- Consider adjusting queue order
- Notify doctor of potential delay
- Call patient if needed

---

## 🔐 Security & Authorization

### Admin-Only Access
```javascript
const verifyAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ 
      message: 'Access denied. Admin only.' 
    });
  }
  next();
};
```

### Authentication Flow
1. Admin logs in → Receives JWT token
2. Token includes role: 'admin'
3. Every API call includes: `Authorization: Bearer <token>`
4. Server verifies token with `verifyToken` middleware
5. Server verifies admin role with `verifyAdmin` middleware
6. Only admins can access location endpoints

### Patient Privacy
- Patients must enable location tracking (opt-in)
- Only shows patients in next 5 tokens
- Location data not permanently stored
- Only admin role can view locations

---

## 📈 Performance Considerations

### Auto-Refresh Interval
- **Current:** 10 seconds
- **Rationale:** Balance between real-time updates and server load
- **Customizable:** Change in `AdminLocationMap.jsx`

```javascript
const interval = setInterval(fetchActivePatients, 10000); // 10 seconds
```

### Data Optimization
- Only fetches next 5 patients per doctor
- In-memory location storage (locationService)
- No database queries for location data
- Lightweight API responses

### Scalability
- Handles multiple doctors simultaneously
- Grid layout adapts to screen size
- Efficient sorting algorithms
- Minimal re-renders with React hooks

---

## 🧪 Testing the Feature

### Test as Admin:

1. **Login to Admin Dashboard**
   ```
   URL: http://localhost:5176/admin/login
   Email: admin@hospital.com
   Password: admin123
   ```

2. **Navigate to Locations Tab**
   - Click "📍 Patient Locations" tab
   - Should see grid of patient cards

3. **Test with Patient Tracking**
   - Open another browser/incognito window
   - Login as patient: `shharish0123@gmail.com` / `1234`
   - Enable location tracking on patient dashboard
   - Go back to admin dashboard
   - Patient should appear in location grid

4. **Verify Data Accuracy**
   - Check token number matches appointment
   - Verify queue position (1-5)
   - Confirm distance calculation
   - Validate ETA display
   - Check color coding based on distance

5. **Test Auto-Refresh**
   - Leave admin dashboard open
   - Move patient closer (simulate with location change)
   - Watch card update automatically every 10 seconds

---

## 🛠️ Customization Options

### Change Proximity Thresholds
**File:** `client/src/components/AdminLocationMap.jsx`

```javascript
const getStatusColor = (distance) => {
  if (distance < 500) return '#2ecc71';   // Green - Change 500 to your value
  if (distance < 1000) return '#f39c12';  // Orange - Change 1000
  if (distance < 5000) return '#3498db';  // Blue - Change 5000
  return '#95a5a6';                        // Gray
};
```

### Adjust Token Window
**File:** `server/routes/adminLocation.js`

```javascript
// Show next 5 appointments (change 5 to desired number)
const next5Appointments = queue.slice(0, 5);
```

### Modify Refresh Interval
**File:** `client/src/components/AdminLocationMap.jsx`

```javascript
// Refresh every 10 seconds (change 10000 to milliseconds desired)
const interval = setInterval(fetchActivePatients, 10000);
```

### Customize Hospital Location
**File:** `server/.env`

```env
# Update to your hospital coordinates
HOSPITAL_LAT=13.0827
HOSPITAL_LNG=80.2707
HOSPITAL_RADIUS=500  # Detection radius in meters
```

---

## 🐛 Troubleshooting

### No Patients Displayed

**Possible Causes:**
1. No appointments scheduled
2. All appointments are beyond next 5 tokens
3. Server not running
4. Network error

**Solutions:**
- Check if appointments exist in database
- Verify patient has location tracking enabled
- Ensure server is running on port 5000
- Check browser console for errors

---

### Location Not Updating

**Possible Causes:**
1. Patient disabled location tracking
2. GPS signal weak
3. Browser blocked geolocation
4. Network connectivity issues

**Solutions:**
- Ask patient to enable tracking
- Check GPS signal strength
- Verify browser permissions
- Test network connection

---

### "Access Denied" Error

**Cause:** Not logged in as admin

**Solution:**
- Ensure logged in with admin credentials
- Check JWT token in localStorage
- Verify token contains role: 'admin'
- Re-login if token expired

---

### Incorrect Distance/ETA

**Possible Causes:**
1. Wrong hospital coordinates
2. GPS accuracy low
3. Old location data

**Solutions:**
- Update HOSPITAL_LAT/LNG in .env
- Check accuracy value (should be <50m)
- Wait for next location update

---

## 📊 Benefits & Use Cases

### For Hospital Administration
✅ **Optimize Reception Staffing**
- See approaching patients 10-15 min before arrival
- Prepare registration counters
- Reduce patient wait time at reception

✅ **Improve Doctor Scheduling**
- Know when patients are nearby
- Adjust break times based on arrivals
- Reduce idle time between patients

✅ **Enhance Queue Management**
- Identify late patients early
- Adjust queue order proactively
- Call patients if significantly delayed

✅ **Better Resource Allocation**
- Prepare exam rooms in advance
- Coordinate with lab/imaging departments
- Optimize staff deployment

### For Patient Experience
✅ **Reduced Wait Times**
- Doctor ready when patient arrives
- Smooth check-in process
- Better time management

✅ **Proactive Communication**
- Hospital knows you're coming
- No surprises for staff
- Professional service experience

---

## 🔮 Future Enhancements

### Potential Features
1. **Interactive Map View**
   - Google Maps integration
   - Show all patients on map
   - Hospital marker
   - Patient location markers

2. **Push Notifications**
   - Alert admin when patient arrives
   - Notify doctor of approaching patients
   - Send alerts for delays

3. **Historical Tracking**
   - Store location history
   - Analyze travel patterns
   - Identify frequently delayed routes

4. **Advanced Analytics**
   - Average arrival time by distance
   - Peak traffic hours
   - Patient punctuality scores

5. **Integration with Traffic Data**
   - Real-time traffic conditions
   - Route optimization suggestions
   - Delay predictions

6. **Multi-Hospital Support**
   - Track patients across branches
   - Branch-wise dashboards
   - Transfer coordination

---

## 📝 Configuration Summary

### Environment Variables (.env)
```env
# Hospital Location (Chennai, India)
HOSPITAL_LAT=13.0827
HOSPITAL_LNG=80.2707
HOSPITAL_RADIUS=500

# Google Maps API
GOOGLE_MAPS_API_KEY=AIzaSyBuJtdI2QW80vvs75rjzXo4wz247nPaWic

# Server Configuration
PORT=5000
```

### Frontend Configuration
- **Base URL:** `http://localhost:5000`
- **Auto-refresh:** 10 seconds
- **Token window:** Next 5 patients

### Backend Configuration
- **Queue algorithm:** Sort by appointment date + token number
- **Distance calculation:** Haversine formula
- **Proximity threshold:** 500m for "arrived"
- **Location storage:** In-memory Map

---

## 📞 Support & Maintenance

### Common Admin Tasks

1. **Check System Status**
   - Go to Location Statistics endpoint
   - View active tracking count
   - Monitor average distances/ETAs

2. **Verify Patient Tracking**
   - Ask patient to enable tracking
   - Check if patient appears in grid
   - Verify location updates every 30 seconds

3. **Debug Location Issues**
   - Check browser console
   - Verify GPS permissions
   - Test with another patient

4. **Update Hospital Location**
   - Edit server/.env file
   - Restart server
   - Clear browser cache

---

## 🎓 Technical Details

### Queue Position Calculation
```javascript
// Group appointments by doctor
const doctorQueues = {};
appointments.forEach(apt => {
  const doctorId = apt.doctor._id.toString();
  if (!doctorQueues[doctorId]) {
    doctorQueues[doctorId] = [];
  }
  doctorQueues[doctorId].push(apt);
});

// Get next 5 from each doctor's queue
for (const doctorId in doctorQueues) {
  const queue = doctorQueues[doctorId];
  const next5Appointments = queue.slice(0, 5);
  
  next5Appointments.forEach((apt, index) => {
    // index is the queue position (0-4)
    const queuePosition = index + 1; // Convert to 1-5
  });
}
```

### Distance Calculation (Haversine)
```javascript
const calculateDistance = (lat1, lng1) => {
  const lat2 = process.env.HOSPITAL_LAT;
  const lng2 = process.env.HOSPITAL_LNG;
  
  const R = 6371e3; // Earth radius in meters
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lng2 - lng1) * Math.PI / 180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // Distance in meters
};
```

---

## 🏁 Conclusion

The **Admin Location Tracking** feature provides powerful real-time visibility into patient arrivals, enabling:

✅ Proactive queue management  
✅ Optimized resource allocation  
✅ Reduced patient wait times  
✅ Improved operational efficiency  
✅ Better patient experience  

**Status:** ✅ Fully Implemented and Operational

**Next Steps:**
1. Test with real patient data
2. Gather admin feedback
3. Consider future enhancements
4. Monitor performance metrics

---

**Documentation Version:** 1.0  
**Last Updated:** November 12, 2025  
**Author:** Smart Queue Management Team
