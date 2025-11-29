# API Documentation

## Base URL

```
http://localhost:5000/api
```

## Authentication

All protected routes require a JWT token in the Authorization header:

```
Authorization: Bearer <token>
```

---

## Admin Authentication

### Admin Signup

**POST** `/admin/auth/signup`

Register a new admin account.

**Request Body:**
```json
{
  "username": "admin123",
  "email": "admin@hospital.com",
  "password": "password123",
  "hospitalCode": "HOSP001"
}
```

**Response:**
```json
{
  "message": "Admin registered successfully",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "64abc123...",
    "username": "admin123",
    "email": "admin@hospital.com",
    "role": "admin"
  }
}
```

### Admin Login

**POST** `/admin/auth/login`

**Request Body:**
```json
{
  "email": "admin@hospital.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "64abc123...",
    "username": "admin123",
    "email": "admin@hospital.com",
    "role": "admin"
  }
}
```

---

## Doctor Authentication

### Doctor Signup

**POST** `/doctor/auth/signup`

**Request Body:**
```json
{
  "name": "Dr. John Smith",
  "specialization": "Cardiology",
  "experience": 10,
  "contact": "+1234567890",
  "email": "doctor@hospital.com",
  "availableDays": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
  "password": "password123"
}
```

**Response:**
```json
{
  "message": "Doctor registered successfully",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "64abc456...",
    "name": "Dr. John Smith",
    "email": "doctor@hospital.com",
    "specialization": "Cardiology",
    "role": "doctor"
  }
}
```

### Doctor Login

**POST** `/doctor/auth/login`

**Request Body:**
```json
{
  "email": "doctor@hospital.com",
  "password": "password123"
}
```

### Get All Doctors

**GET** `/doctor/auth`

**Response:**
```json
[
  {
    "id": "64abc456...",
    "name": "Dr. John Smith",
    "specialization": "Cardiology",
    "experience": 10,
    "contact": "+1234567890",
    "email": "doctor@hospital.com",
    "availableDays": ["Monday", "Tuesday", "Wednesday"],
    "status": "available"
  }
]
```

---

## Patient Authentication

### Patient Signup

**POST** `/patient/auth/signup`

**Request Body:**
```json
{
  "name": "John Doe",
  "age": 35,
  "gender": "male",
  "place": "New York, NY",
  "phone": "+1234567890",
  "email": "patient@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "message": "Patient registered successfully",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "64abc789...",
    "name": "John Doe",
    "email": "patient@example.com",
    "phone": "+1234567890",
    "role": "patient"
  }
}
```

### Patient Login

**POST** `/patient/auth/login`

**Request Body:**
```json
{
  "emailOrPhone": "patient@example.com",
  "password": "password123"
}
```

---

## Appointments

### Create Appointment

**POST** `/appointments`

**Auth Required:** Patient role

**Request Body:**
```json
{
  "doctor": "64abc456...",
  "date": "2025-11-20",
  "timeSlot": "morning",
  "description": "Regular checkup"
}
```

**Response:**
```json
{
  "message": "Appointment booked successfully",
  "appointment": {
    "id": "64def123...",
    "patient": "64abc789...",
    "doctor": {
      "id": "64abc456...",
      "name": "Dr. John Smith",
      "specialization": "Cardiology"
    },
    "tokenNumber": "T001",
    "date": "2025-11-20",
    "timeSlot": "morning",
    "description": "Regular checkup",
    "status": "waiting",
    "queuePosition": 1,
    "estimatedWaitTime": 15
  }
}
```

### Get My Appointments (Patient)

**GET** `/appointments/my-appointments`

**Auth Required:** Patient role

**Response:**
```json
[
  {
    "id": "64def123...",
    "tokenNumber": "T001",
    "doctor": {
      "name": "Dr. John Smith",
      "specialization": "Cardiology"
    },
    "date": "2025-11-20",
    "timeSlot": "morning",
    "status": "waiting",
    "queuePosition": 1,
    "estimatedWaitTime": 15
  }
]
```

### Get Doctor Queue

**GET** `/appointments/doctor-queue`

**Auth Required:** Doctor role

**Response:**
```json
[
  {
    "id": "64def123...",
    "tokenNumber": "T001",
    "patient": {
      "name": "John Doe",
      "age": 35,
      "gender": "male",
      "phone": "+1234567890"
    },
    "date": "2025-11-20",
    "timeSlot": "morning",
    "status": "waiting",
    "queuePosition": 1
  }
]
```

### Update Appointment Status

**PATCH** `/appointments/:id/status`

**Auth Required:** Doctor role

**Request Body:**
```json
{
  "status": "in-progress"
}
```

**Allowed Status Values:**
- `waiting`
- `in-progress`
- `completed`
- `cancelled`

**Response:**
```json
{
  "id": "64def123...",
  "tokenNumber": "T001",
  "patient": {
    "name": "John Doe",
    "age": 35,
    "gender": "male",
    "phone": "+1234567890"
  },
  "status": "in-progress",
  "queuePosition": 1
}
```

### Get All Appointments (Admin)

**GET** `/appointments/all`

**Auth Required:** Admin role

**Response:**
```json
[
  {
    "id": "64def123...",
    "tokenNumber": "T001",
    "patient": {
      "name": "John Doe",
      "email": "patient@example.com",
      "phone": "+1234567890"
    },
    "doctor": {
      "name": "Dr. John Smith",
      "specialization": "Cardiology"
    },
    "date": "2025-11-20",
    "timeSlot": "morning",
    "status": "waiting"
  }
]
```

---

## Error Responses

### 400 Bad Request
```json
{
  "message": "Validation error message"
}
```

### 401 Unauthorized
```json
{
  "message": "Invalid credentials"
}
```

### 403 Forbidden
```json
{
  "message": "Access denied"
}
```

### 404 Not Found
```json
{
  "message": "Resource not found"
}
```

### 500 Internal Server Error
```json
{
  "message": "Server error",
  "error": "Error details"
}
```

---

## Testing with Postman/cURL

### Example cURL Request

```bash
# Login
curl -X POST http://localhost:5000/api/patient/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "emailOrPhone": "patient@example.com",
    "password": "password123"
  }'

# Create Appointment (with token)
curl -X POST http://localhost:5000/api/appointments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "doctor": "64abc456...",
    "date": "2025-11-20",
    "timeSlot": "morning",
    "description": "Regular checkup"
  }'
```

---

## Rate Limiting

Currently no rate limiting is implemented. For production, consider implementing:
- 100 requests per 15 minutes per IP
- 5 failed login attempts per hour

## Pagination

For large datasets, implement pagination:
```
GET /api/appointments/all?page=1&limit=10
```

## Websockets (Future)

For real-time queue updates, implement Socket.io:
```javascript
socket.on('queueUpdate', (data) => {
  // Handle queue position changes
});
```
