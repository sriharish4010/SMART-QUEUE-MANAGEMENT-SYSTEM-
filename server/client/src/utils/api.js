import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/';
    } else if (error.response?.status === 403) {
      // Log the error details for debugging
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      console.error('403 Forbidden - User role:', user.role, 'Required: admin');
      console.error('Error:', error.response?.data);
    }
    return Promise.reject(error);
  }
);

// Auth APIs
export const authAPI = {
  // Admin
  adminSignup: (data) => api.post('/admin/auth/signup', data),
  adminLogin: (data) => api.post('/admin/auth/login', data),
  
  // Doctor
  doctorSignup: (data) => api.post('/doctor/auth/signup', data),
  doctorLogin: (data) => api.post('/doctor/auth/login', data),
  getAllDoctors: () => api.get('/doctor/auth'),
  
  // Patient
  patientSignup: (data) => api.post('/patient/auth/signup', data),
  patientLogin: (data) => api.post('/patient/auth/login', data),
  
  // Aadhaar OTP verification
  sendAadhaarOtp: (data) => api.post('/patient/auth/send-aadhaar-otp', data),
  verifyAadhaarOtp: (data) => api.post('/patient/auth/verify-aadhaar-otp', data),
};

// Appointment APIs
export const appointmentAPI = {
  createAppointment: (data) => api.post('/appointments', data),
  getMyAppointments: () => api.get('/appointments/my-appointments'),
  getDoctorQueue: () => api.get('/appointments/doctor-queue'),
  updateAppointmentStatus: (id, status) => api.patch(`/appointments/${id}/status`, { status }),
  getAllAppointments: () => api.get('/appointments/all'),
};

export default api;
