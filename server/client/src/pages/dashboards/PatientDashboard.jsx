import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import { useLanguage } from '../../context/LanguageContext';
import { useTranslation } from '../../utils/translations';
import LocationTracker from '../../components/LocationTracker';
import NotificationBell from '../../components/NotificationBell';
import PatientPrescriptions from '../../components/PatientPrescriptions';
import CurrentTime from '../../components/CurrentTime';
import ChatbotPro from '../../components/ChatbotPro';

function PatientDashboard() {
  const navigate = useNavigate();
  const { user, logout, isAuthenticated, loading } = useAuth();
  const { language } = useLanguage();
  const { t } = useTranslation(language);
  
  // Helper function to translate specialization
  const translateSpecialization = (spec) => {
    if (!spec) return '';
    // Try to get translation, fallback to original if not found
    return t(spec) || spec;
  };
  
  // Helper function to transliterate names to Tamil (only for Tamil language)
  const transliterateName = (name) => {
    if (!name || language !== 'ta') return name;
    
    const nameMap = {
      // Common names in your database
      'vishnu': 'விஷ்ணு',
      'harish': 'ஹரிஷ்',
      'harisharan': 'ஹரிஷரன்',
      'sudhan': 'சுதன்',
      'kumar': 'குமார்',
      'prasanth': 'பிரசாந்த்',
      'loganathan': 'லோகநாதன்',
      // Common titles
      'dr.': 'டாக்டர்',
      'dr': 'டாக்டர்',
    };
    
    const lowerName = name.toLowerCase().trim();
    
    // Check for exact match first
    if (nameMap[lowerName]) {
      return nameMap[lowerName];
    }
    
    // Check for multi-word names (like "sudhan kumar")
    const words = lowerName.split(' ');
    const transliterated = words.map(word => nameMap[word] || word).join(' ');
    
    if (transliterated !== lowerName) {
      return transliterated;
    }
    
    return name; // Return original if no mapping found
  };
  
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [myAppointments, setMyAppointments] = useState([]);
  const [availableDoctors, setAvailableDoctors] = useState([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [liveTracking, setLiveTracking] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [availableTimeSlots, setAvailableTimeSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [bookingData, setBookingData] = useState({
    doctor: '',
    date: '',
    timeSlot: '',
    description: ''
  });
  
  // Profile modal states
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    aadhaar: user?.aadhaar || ''
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [activeTab, setActiveTab] = useState('profile'); // 'profile' or 'password'
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    console.log('🔍 PatientDashboard - Auth state:', {
      isAuthenticated,
      user,
      userRole: user?.role,
      loading
    });
    
    // Wait for auth context to finish loading
    if (loading) {
      console.log('🔍 Auth context still loading...');
      return;
    }
    
    // Check if user is authenticated and is a patient
    if (!isAuthenticated || !user) {
      console.log('🔍 Redirecting to login - not authenticated');
      navigate('/patient/login');
      return;
    }

    if (user.role !== 'patient') {
      console.log('🔍 Redirecting to home - wrong role:', user.role);
      alert('Access denied. Please login as a patient.');
      logout();
      navigate('/');
      return;
    }

    const loadData = async () => {
      try {
        await fetchAppointments();
        await fetchDoctors();
      } catch (err) {
        console.error('Error loading dashboard data:', err);
      }
    };
    
    loadData();

    // Set up auto-refresh for live tracking (every 5 seconds)
    const interval = setInterval(() => {
      if (liveTracking) {
        fetchAppointments().catch(err => console.error('Auto-refresh error:', err));
        setLastUpdate(new Date());
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [loading, liveTracking, isAuthenticated, user, navigate, logout]);

  const fetchAppointments = async () => {
    try {
      const response = await api.get('/appointments/my-appointments');
      setMyAppointments(response.data);
      setAppointmentsLoading(false);
    } catch (error) {
      console.error('Error fetching appointments:', error);
      console.error('Error response:', error.response?.data);
      setAppointmentsLoading(false);
      // Don't show alert for fetch errors, just log them
    }
  };

  const fetchDoctors = async () => {
    setLoadingDoctors(true);
    try {
      console.log('🔍 Fetching doctors...');
      const response = await api.get('/doctor/auth');
      console.log('✅ Fetched doctors:', response.data);
      console.log('📊 Total doctors:', response.data.length);
      setAvailableDoctors(response.data);
    } catch (error) {
      console.error('❌ Error fetching doctors:', error);
      console.error('Error response:', error.response?.data);
      // Don't show alert for fetch errors, just log them
    } finally {
      setLoadingDoctors(false);
    }
  };

  const fetchAvailableTimeSlots = async (doctorId, date) => {
    if (!doctorId || !date) return;
    
    setLoadingSlots(true);
    try {
      console.log('🔍 Fetching time slots for doctor:', doctorId, 'date:', date);
      const response = await api.get(`/appointments/available-slots/${doctorId}/${date}`);
      console.log('✅ Available time slots:', response.data);
      setAvailableTimeSlots(response.data.availableSlots || []);
    } catch (error) {
      console.error('❌ Error fetching time slots:', error);
      setAvailableTimeSlots([]);
      if (error.response?.status === 404) {
        alert('Doctor not found. Please select a different doctor.');
      } else {
        alert('Unable to fetch available time slots. Please try again.');
      }
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Profile modal functions
  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setUpdating(true);
    
    try {
      const response = await api.put('/patient/auth/profile', profileData);
      alert('Profile updated successfully!');
      // Update the user context with new data
      if (response.data.patient) {
        // You might need to update the auth context here
        setProfileData({
          name: response.data.patient.name,
          email: response.data.patient.email,
          phone: response.data.patient.phone,
          aadhaar: response.data.patient.aadhaar
        });
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      alert(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setUpdating(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      alert('New passwords do not match!');
      return;
    }
    
    if (passwordData.newPassword.length < 6) {
      alert('Password must be at least 6 characters long!');
      return;
    }
    
    setUpdating(true);
    
    try {
      await api.put('/patient/auth/change-password', {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });
      alert('Password changed successfully!');
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
    } catch (error) {
      console.error('Error changing password:', error);
      alert(error.response?.data?.message || 'Failed to change password');
    } finally {
      setUpdating(false);
    }
  };

  const openProfileModal = () => {
    setProfileData({
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      aadhaar: user?.aadhaar || ''
    });
    setShowProfileModal(true);
  };

  const handleBooking = async (e) => {
    e.preventDefault();
    
    if (!bookingData.timeSlot) {
      alert('Please select a time slot.');
      return;
    }
    
    try {
      await api.post('/appointments', {
        doctor: bookingData.doctor,
        date: bookingData.date,
        timeSlot: bookingData.timeSlot,
        description: bookingData.description
      });
      setShowBookingModal(false);
      setBookingData({ doctor: '', date: '', timeSlot: '', description: '' });
      setAvailableTimeSlots([]);
      alert('Appointment booked successfully!');
      fetchAppointments();
    } catch (error) {
      console.error('Error booking appointment:', error);
      alert(error.response?.data?.message || 'Failed to book appointment');
    }
  };

  // Handle doctor or date change to fetch available slots
  const handleDoctorDateChange = (field, value) => {
    const newBookingData = { ...bookingData, [field]: value };
    
    // Reset time slot when doctor or date changes
    if (field === 'doctor' || field === 'date') {
      newBookingData.timeSlot = '';
      setAvailableTimeSlots([]);
    }
    
    setBookingData(newBookingData);
    
    // Fetch time slots if both doctor and date are selected
    if (newBookingData.doctor && newBookingData.date) {
      fetchAvailableTimeSlots(newBookingData.doctor, newBookingData.date);
    }
  };

  // Show loading screen while authentication is loading
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-md">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-blue-600">{t('patient')} {t('dashboard')}</h1>
            <p className="text-gray-600 text-sm">{t('welcome')}, {transliterateName(user?.name)}</p>
          </div>
          <div className="flex items-center space-x-4">
            {/* Notification Bell */}
            <NotificationBell />
            
            {/* Profile Icon */}
            <div className="relative group">
              <div 
                className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center cursor-pointer hover:bg-blue-700 transition-colors"
                onClick={openProfileModal}
              >
                <svg 
                  className="w-6 h-6 text-white" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" 
                  />
                </svg>
              </div>
              {/* Profile Tooltip */}
              <div className="absolute right-0 top-12 bg-white rounded-lg shadow-lg p-3 min-w-48 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-10">
                <div className="text-sm font-medium text-gray-900">{transliterateName(user?.name)}</div>
                <div className="text-xs text-gray-500 mt-1">{user?.email}</div>
                <div className="text-xs text-gray-500">{t('patient')} {t('account')}</div>
              </div>
            </div>
            
            {/* Live Tracking Indicator */}
            <div className="flex items-center space-x-2 bg-green-50 px-4 py-2 rounded-lg">
              <div className={`w-2 h-2 rounded-full ${liveTracking ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`}></div>
              <span className="text-sm font-medium text-gray-700">
                {liveTracking ? t('liveTracking') : t('paused')}
              </span>
              <button
                onClick={() => setLiveTracking(!liveTracking)}
                className="text-xs text-blue-600 hover:text-blue-700 font-medium"
              >
                {liveTracking ? t('pause') : t('resume')}
              </button>
            </div>
            <button
              onClick={handleLogout}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              {t('logout')}
            </button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-6 py-8">
        {/* Live Update Banner */}
        {liveTracking && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <svg className="w-5 h-5 text-blue-600 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <div>
                <p className="text-blue-800 font-medium text-sm">{t('liveTrackingEnabled')}</p>
                <p className="text-blue-600 text-xs">{t('updatesEvery5Seconds')} {lastUpdate.toLocaleTimeString()}</p>
              </div>
            </div>
            <button
              onClick={() => fetchAppointments()}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm font-medium"
            >
              {t('refreshNow')}
            </button>
          </div>
        )}

        {/* Live Token Tracking by Doctor */}
        {(() => {
          const todayAppointments = myAppointments.filter(apt => 
            new Date(apt.date).toDateString() === new Date().toDateString() && 
            apt.status !== 'completed' && 
            apt.status !== 'cancelled'
          );
          
          if (todayAppointments.length === 0) return null;
          
          return (
            <div className="bg-white rounded-lg shadow-lg p-6 mb-8 border-l-4 border-blue-600">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                  <span className="text-2xl">🎫</span>
                  {t('liveTokenTracking')}
                </h3>
                <div className="flex items-center space-x-2 bg-green-50 px-3 py-1 rounded-full">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-green-700 text-sm font-medium">{t('live')}</span>
                </div>
              </div>
              
              <div className="space-y-4">
                {todayAppointments.map((appointment) => {
                  const peopleAhead = appointment.queuePosition - 1;
                  const estimatedWait = appointment.queuePosition * 15;
                  
                  return (
                    <div 
                      key={appointment._id}
                      className={`border-2 rounded-lg p-5 transition-all ${
                        appointment.status === 'in-progress' 
                          ? 'border-blue-500 bg-gradient-to-r from-blue-50 to-blue-100 shadow-lg' 
                          : appointment.status === 'checked-in'
                          ? 'border-green-500 bg-gradient-to-r from-green-50 to-green-100'
                          : 'border-gray-300 bg-gray-50'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          {/* Header: Token + Doctor */}
                          <div className="flex items-center gap-3 mb-3">
                            <span className={`px-4 py-2 rounded-lg font-bold text-xl ${
                              appointment.status === 'in-progress' 
                                ? 'bg-blue-600 text-white animate-pulse shadow-lg' 
                                : appointment.status === 'checked-in'
                                ? 'bg-green-600 text-white'
                                : 'bg-gray-600 text-white'
                            }`}>
                              #{appointment.tokenNumber}
                            </span>
                            <div>
                              <h4 className="font-bold text-gray-900 text-lg">{transliterateName('Dr. ' + appointment.doctor?.name)}</h4>
                              <p className="text-gray-600 text-sm">{translateSpecialization(appointment.doctor?.specialization)}</p>
                            </div>
                          </div>
                          
                          {/* Status Banner */}
                          {appointment.status === 'in-progress' && (
                            <div className="bg-blue-600 text-white px-4 py-3 rounded-lg mb-3 flex items-center gap-2 animate-pulse">
                              <span className="text-2xl">🔔</span>
                              <div>
                                <p className="font-bold text-lg">{t('yourTurn').toUpperCase()}!</p>
                                <p className="text-sm text-blue-100">{t('pleaseCheckIn')}</p>
                              </div>
                            </div>
                          )}
                          
                          {appointment.status === 'checked-in' && (
                            <div className="bg-green-600 text-white px-4 py-3 rounded-lg mb-3 flex items-center gap-2">
                              <span className="text-2xl">✅</span>
                              <div>
                                <p className="font-bold">{t('checkedIn')} - {t('inQueue')}</p>
                                <p className="text-sm text-green-100">{t('readyToSee')}</p>
                              </div>
                            </div>
                          )}
                          
                          {/* Queue Information */}
                          <div className="grid grid-cols-3 gap-4 mb-3">
                            <div className="bg-white p-3 rounded-lg shadow-sm">
                              <p className="text-xs text-gray-500 mb-1">{t('queuePosition')}</p>
                              <p className="text-2xl font-bold text-blue-600">#{appointment.queuePosition}</p>
                            </div>
                            <div className="bg-white p-3 rounded-lg shadow-sm">
                              <p className="text-xs text-gray-500 mb-1">{t('peopleAhead')}</p>
                              <p className="text-2xl font-bold text-orange-600">{peopleAhead}</p>
                            </div>
                            <div className="bg-white p-3 rounded-lg shadow-sm">
                              <p className="text-xs text-gray-500 mb-1">{t('estimatedWait')}</p>
                              <p className="text-2xl font-bold text-purple-600">~{estimatedWait}{t('minutes').charAt(0)}</p>
                            </div>
                          </div>
                          
                          {/* Time Slot */}
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <span>🕐</span>
                            <span>{t('timeSlot')}: <strong className="text-gray-800">{appointment.timeSlot}</strong></span>
                          </div>
                          
                          {/* Progress Indicator */}
                          {appointment.status === 'checked-in' && peopleAhead > 0 && (
                            <div className="mt-3">
                              <div className="flex justify-between text-xs text-gray-600 mb-1">
                                <span>{t('queueProgress')}</span>
                                <span>{Math.round(((appointment.queuePosition - peopleAhead) / appointment.queuePosition) * 100)}%</span>
                              </div>
                              <div className="w-full bg-gray-200 rounded-full h-2">
                                <div 
                                  className="bg-gradient-to-r from-green-500 to-blue-500 h-2 rounded-full transition-all duration-500"
                                  style={{ width: `${((appointment.queuePosition - peopleAhead) / appointment.queuePosition) * 100}%` }}
                                ></div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              
              <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-start gap-2">
                <span className="text-blue-600 text-xl">💡</span>
                <div className="text-sm text-blue-800">
                  <p className="font-medium mb-1">{t('howItWorks')}</p>
                  <ul className="text-xs text-blue-700 space-y-1 ml-4 list-disc">
                    <li>{t('positionUpdatesAutomatically')}</li>
                    <li>{t('notificationWhenYourTurn')}</li>
                    <li>{t('estimatedWaitBasedOn15Min')}</li>
                  </ul>
                </div>
              </div>
            </div>
          );
        })()}

        {/* My Prescriptions - View prescriptions from doctors */}
        <PatientPrescriptions />

        {/* Quick Actions */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <button
            onClick={() => setShowBookingModal(true)}
            className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow"
          >
            <div className="text-center">
              <div className="text-4xl mb-2">📅</div>
              <h3 className="text-xl font-bold">{t('bookAppointment')}</h3>
              <p className="text-sm text-blue-100 mt-2">{t('scheduleWithDoctor')}</p>
            </div>
          </button>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-center">
              <div className="text-4xl mb-2">🎫</div>
              <h3 className="text-xl font-bold text-gray-800">{t('myTokens')}</h3>
              <p className="text-2xl font-bold text-blue-600 mt-2">{myAppointments.length}</p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-center">
              <div className="text-4xl mb-2">📍</div>
              <h3 className="text-xl font-bold text-gray-800">{t('trackQueue')}</h3>
              <p className="text-sm text-gray-600 mt-2">{t('realTimeUpdates')}</p>
            </div>
          </div>
        </div>

        {/* Location Tracker - Show for today's active appointments */}
        {(() => {
          const todayAppointment = myAppointments.find(apt => 
            new Date(apt.date).toDateString() === new Date().toDateString() && 
            apt.status !== 'completed' && 
            apt.status !== 'cancelled'
          );
          
          return todayAppointment ? (
            <LocationTracker
              appointmentId={todayAppointment._id}
              doctorId={todayAppointment.doctor?._id}
              enabled={true}
            />
          ) : null;
        })()}

        {/* My Appointments */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h3 className="text-xl font-bold text-gray-800 mb-6">{t('myAppointments')}</h3>
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">{t('loadingAppointments')}</p>
            </div>
          ) : myAppointments.length > 0 ? (
            <div className="space-y-4">
              {myAppointments.map((appointment) => {
                const isToday = new Date(appointment.date).toDateString() === new Date().toDateString();
                const peopleAhead = appointment.queuePosition - 1;
                
                return (
                  <div 
                    key={appointment._id} 
                    className={`border-2 rounded-lg p-6 transition-all ${
                      appointment.status === 'in-progress' 
                        ? 'border-blue-500 bg-blue-50 shadow-lg' 
                        : 'border-gray-200 bg-white'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        {/* Token and Doctor Info */}
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center space-x-3">
                            <span className={`px-4 py-2 rounded-lg font-bold text-lg ${
                              appointment.status === 'in-progress' 
                                ? 'bg-blue-600 text-white animate-pulse' 
                                : 'bg-blue-600 text-white'
                            }`}>
                              {t('tokenNumber')} #{appointment.tokenNumber}
                            </span>
                            <div>
                              <h4 className="font-bold text-gray-800 text-lg">{transliterateName(appointment.doctor?.name)}</h4>
                              <p className="text-gray-600 text-sm">{translateSpecialization(appointment.doctor?.specialization)}</p>
                            </div>
                          </div>
                          
                          {/* Live Status Badge */}
                          {isToday && appointment.status === 'waiting' && (
                            <div className="flex items-center space-x-2 bg-yellow-50 px-3 py-2 rounded-lg">
                              <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></div>
                              <span className="text-yellow-700 text-sm font-medium">{t('inQueue')}</span>
                            </div>
                          )}
                          {appointment.status === 'in-progress' && (
                            <div className="flex items-center space-x-2 bg-blue-100 px-3 py-2 rounded-lg">
                              <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse"></div>
                              <span className="text-blue-700 text-sm font-bold">{t('yourTurnNow')}</span>
                            </div>
                          )}
                        </div>
                        
                        {/* Appointment Details Grid */}
                        <div className="grid md:grid-cols-2 gap-4 mb-4">
                          <div>
                            <p className="text-gray-600 text-sm">📅 {t('date')}</p>
                            <p className="font-semibold text-gray-800">{new Date(appointment.date).toLocaleDateString()}</p>
                            {isToday && <span className="text-green-600 text-xs font-medium">• {t('today')}</span>}
                          </div>
                          <div>
                            <p className="text-gray-600 text-sm">📍 {t('queuePosition')}</p>
                            <p className="font-bold text-blue-600 text-xl">#{appointment.queuePosition}</p>
                          </div>
                        </div>

                        {/* Live Queue Status */}
                        {isToday && appointment.status === 'waiting' && (
                          <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 rounded-lg p-4 mb-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-gray-700 font-medium mb-1">
                                  {peopleAhead === 0 
                                    ? `🎉 ${t('youreNextInLine')}` 
                                    : `👥 ${peopleAhead} ${peopleAhead === 1 ? t('person') : t('people')} ${t('aheadOfYou')}`
                                  }
                                </p>
                                <p className="text-gray-600 text-sm">
                                  ⏱️ {t('estimatedWait')}: <span className="font-semibold text-orange-600">
                                    ~{appointment.queuePosition * 15} {t('minutes')}
                                  </span>
                                </p>
                              </div>
                              <div className="text-3xl">
                                {peopleAhead === 0 ? '🔔' : '⏳'}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Status Indicator and Action Buttons */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <span className={`px-4 py-2 rounded-full text-sm font-medium ${
                              appointment.status === 'waiting' ? 'bg-yellow-100 text-yellow-800' :
                              appointment.status === 'in-progress' ? 'bg-blue-100 text-blue-800' :
                              appointment.status === 'completed' ? 'bg-green-100 text-green-800' :
                              appointment.status === 'scheduled' ? 'bg-purple-100 text-purple-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              {appointment.status === 'waiting' ? `⏰ ${t('waiting')}` :
                               appointment.status === 'scheduled' ? `📅 ${t('scheduled')}` :
                               appointment.status === 'in-progress' ? `🏥 ${t('inProgress')}` :
                               appointment.status === 'completed' ? `✅ ${t('completed')}` :
                               appointment.status}
                            </span>
                            
                            {liveTracking && isToday && appointment.status !== 'completed' && appointment.status !== 'cancelled' && (
                              <span className="text-xs text-green-600 flex items-center space-x-1">
                                <div className="w-1.5 h-1.5 bg-green-600 rounded-full animate-pulse"></div>
                                <span>{t('live')}</span>
                              </span>
                            )}
                          </div>
                          
                          {/* Action Buttons */}
                          <div className="flex items-center space-x-2">
                            {appointment.status === 'completed' && (
                              <span className="text-gray-500 text-sm">
                                ✓ Consultation completed
                              </span>
                            )}
                            
                            {(appointment.status === 'waiting' || appointment.status === 'in-progress') && (
                              <button
                                onClick={async () => {
                                  if (window.confirm('Mark this appointment as completed?')) {
                                    try {
                                      console.log('Completing appointment:', appointment._id);
                                      const response = await api.patch(`/appointments/${appointment._id}/patient-status`, { status: 'completed' });
                                      console.log('Complete response:', response.data);
                                      await fetchAppointments();
                                      alert('✅ Appointment marked as completed!');
                                    } catch (error) {
                                      console.error('Error completing appointment:', error);
                                      console.error('Error response:', error.response?.data);
                                      alert(error.response?.data?.message || t('cancelAppointmentFailed'));
                                    }
                                  }
                                }}
                                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors text-sm font-medium flex items-center space-x-1"
                              >
                                <span>×</span>
                                <span>{t('cancel')}</span>
                              </button>
                            )}
                            
                            {(appointment.status === 'scheduled' || appointment.status === 'waiting') && (
                              <button
                                onClick={async () => {
                                  if (window.confirm(t('areYouSureCancelAppointment'))) {
                                    try {
                                      console.log('Cancelling appointment:', appointment._id);
                                      console.log('API URL:', `http://localhost:5000/api/appointments/${appointment._id}/patient-status`);
                                      console.log('Token:', localStorage.getItem('token'));
                                      
                                      const response = await api.patch(`/appointments/${appointment._id}/patient-status`, { status: 'cancelled' });
                                      console.log('Cancel response:', response.data);
                                      await fetchAppointments();
                                      alert(t('appointmentCancelled'));
                                    } catch (error) {
                                      console.error('Error cancelling appointment:', error);
                                      console.error('Error response:', error.response);
                                      console.error('Error data:', error.response?.data);
                                      console.error('Error status:', error.response?.status);
                                      console.error('Error headers:', error.response?.headers);
                                      alert(error.response?.data?.message || 'Failed to cancel appointment. Please try again.');
                                    }
                                  }
                                }}
                                className="bg-red-100 text-red-700 px-4 py-2 rounded-lg hover:bg-red-200 transition-colors text-sm font-medium"
                              >
                                {t('cancel')}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-500 text-lg">{t('noAppointmentsFound')}</p>
              <p className="text-gray-400 text-sm mt-2">{t('bookOneNow')}</p>
            </div>
          )}
        </div>

        {/* Available Doctors */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-gray-800">{t('availableDoctors')}</h3>
            <button
              onClick={fetchDoctors}
              className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm"
            >
              <svg className={`w-4 h-4 ${loadingDoctors ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>{t('refresh')}</span>
            </button>
          </div>
          {loadingDoctors ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">{t('loadingDoctors')}</p>
            </div>
          ) : availableDoctors.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 mb-2">{t('noDoctorsAvailable')}</p>
              <button
                onClick={fetchDoctors}
                className="text-blue-600 hover:text-blue-700 text-sm"
              >
                {t('tryRefreshing')}
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-6">
              {availableDoctors.map((doctor) => (
                <div key={doctor._id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="bg-green-100 w-12 h-12 rounded-full flex items-center justify-center">
                      <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-800">{transliterateName(doctor.name)}</h4>
                      <p className="text-gray-600 text-sm">{translateSpecialization(doctor.specialization)}</p>
                      <p className="text-gray-500 text-xs">{doctor.experience} {t('years')} exp.</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setBookingData({ ...bookingData, doctor: doctor._id });
                      setShowBookingModal(true);
                    }}
                    className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 text-sm"
                  >
                    {t('bookNow')}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Doctors Table */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-6">{t('doctors')}</h3>
          {loadingDoctors ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">{t('loadingDoctors')}</p>
            </div>
          ) : availableDoctors.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">{t('noDoctorsAvailable')}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('name')}</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('specialization')}</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('status')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {availableDoctors.map(doctor => (
                    <tr key={doctor._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-800 font-medium">{transliterateName(doctor.name)}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{translateSpecialization(doctor.specialization)}</td>
                      <td className="px-4 py-3 text-sm">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                          doctor.status === 'available' ? 'bg-green-100 text-green-800' :
                          doctor.status === 'busy' ? 'bg-red-100 text-red-800' :
                          doctor.status === 'on-break' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {doctor.status === 'available' ? t('available') :
                           doctor.status === 'busy' ? t('busy') :
                           doctor.status === 'on-break' ? t('onBreak') :
                           doctor.status || t('available')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Booking Modal */}
      {showBookingModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-6 z-50">
          <div className="bg-white rounded-lg p-8 max-w-md w-full">
            <h3 className="text-2xl font-bold text-gray-800 mb-6">{t('bookAppointment')}</h3>
            <form onSubmit={handleBooking} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{t('selectDoctor')}</label>
                <select
                  value={bookingData.doctor}
                  onChange={(e) => handleDoctorDateChange('doctor', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">{t('chooseDoctor')}</option>
                  {availableDoctors.map((doctor) => (
                    <option key={doctor._id} value={doctor._id}>{transliterateName(doctor.name)} - {translateSpecialization(doctor.specialization)}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{t('date')}</label>
                <input
                  type="date"
                  value={bookingData.date}
                  onChange={(e) => handleDoctorDateChange('date', e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              {/* Time Slot Selection */}
              {bookingData.doctor && bookingData.date && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('selectTimeSlot')} *
                    <span className="text-xs text-gray-500 ml-1">({t('basedOnCurrentTime')})</span>
                  </label>
                  
                  {loadingSlots ? (
                    <div className="bg-gray-50 border border-gray-300 rounded-lg p-4 text-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto mb-2"></div>
                      <p className="text-sm text-gray-600">{t('loadingAvailableSlots')}</p>
                    </div>
                  ) : availableTimeSlots.length > 0 ? (
                    <div className="max-h-48 overflow-y-auto border border-gray-300 rounded-lg">
                      {availableTimeSlots.map((slot, index) => (
                        <label
                          key={index}
                          className={`flex items-center p-3 border-b border-gray-200 transition-colors ${
                            !slot.available 
                              ? 'bg-gray-100 cursor-not-allowed opacity-60' 
                              : bookingData.timeSlot === slot.timeSlot 
                                ? 'bg-blue-100 border-blue-300 cursor-pointer' 
                                : 'cursor-pointer hover:bg-blue-50'
                          }`}
                        >
                          <input
                            type="radio"
                            name="timeSlot"
                            value={slot.timeSlot}
                            checked={bookingData.timeSlot === slot.timeSlot}
                            onChange={(e) => setBookingData({ ...bookingData, timeSlot: e.target.value })}
                            disabled={!slot.available}
                            className="mr-3 text-blue-600 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                          />
                          <div className="flex-1">
                            <span className={`font-medium ${slot.available ? 'text-gray-800' : 'text-gray-500'}`}>
                              {slot.timeSlot}
                            </span>
                            <div className="flex items-center mt-1">
                              {slot.available ? (
                                <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
                                  <span className="w-2 h-2 bg-green-500 rounded-full mr-1"></span>
                                  {t('available')}
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">
                                  <span className="w-2 h-2 bg-red-500 rounded-full mr-1"></span>
                                  BOOKED {slot.tokenNumber ? `(Token: ${slot.tokenNumber})` : ''}
                                </span>
                              )}
                            </div>
                          </div>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-yellow-50 border border-yellow-300 rounded-lg p-4 text-center">
                      <p className="text-sm text-yellow-800">
                        {new Date(bookingData.date).toDateString() === new Date().toDateString() 
                          ? t('noSlotsAvailableToday')
                          : t('noSlotsAvailableSelectedDate')
                        }
                      </p>
                      <p className="text-xs text-yellow-600 mt-1">
                        {t('tryDifferentDateOrDoctor')}
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{t('description')} ({t('optional')})</label>
                <textarea
                  value={bookingData.description}
                  onChange={(e) => setBookingData({ ...bookingData, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  rows="3"
                  placeholder={t('enterDescription')}
                />
              </div>

              {/* Current Time Display */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-blue-800 font-medium">{t('currentTime')}: </span>
                  <CurrentTime className="text-sm text-blue-900" showSeconds={false} />
                </div>
                <p className="text-xs text-blue-600 mt-1">
                  {t('slotsBasedOnCurrentTime')}
                </p>
              </div>

              <div className="flex space-x-3">
                <button
                  type="submit"
                  disabled={!bookingData.timeSlot}
                  className={`flex-1 py-3 rounded-lg font-semibold transition-colors ${
                    bookingData.timeSlot 
                      ? 'bg-blue-600 text-white hover:bg-blue-700' 
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  {t('bookAppointment')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowBookingModal(false);
                    setBookingData({ doctor: '', date: '', timeSlot: '', description: '' });
                    setAvailableTimeSlots([]);
                  }}
                  className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg hover:bg-gray-300 font-semibold"
                >
                  {t('cancel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Profile Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-2xl w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="bg-blue-600 text-white p-4 rounded-t-lg">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold">{t('profile')} {t('settings')}</h2>
                <button
                  onClick={() => setShowProfileModal(false)}
                  className="text-white hover:text-gray-200 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              {/* Tab Navigation */}
              <div className="flex mt-4 space-x-1">
                <button
                  onClick={() => setActiveTab('profile')}
                  className={`flex-1 py-2 px-4 rounded-lg transition-colors ${
                    activeTab === 'profile' 
                      ? 'bg-white text-blue-600 font-medium' 
                      : 'bg-blue-700 text-white hover:bg-blue-800'
                  }`}
                >
                  {t('profile')} {t('info')}
                </button>
                <button
                  onClick={() => setActiveTab('password')}
                  className={`flex-1 py-2 px-4 rounded-lg transition-colors ${
                    activeTab === 'password' 
                      ? 'bg-white text-blue-600 font-medium' 
                      : 'bg-blue-700 text-white hover:bg-blue-800'
                  }`}
                >
                  {t('change')} {t('password')}
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              {activeTab === 'profile' ? (
                <form onSubmit={handleProfileUpdate} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t('name')} *
                    </label>
                    <input
                      type="text"
                      value={profileData.name}
                      onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t('email')} *
                    </label>
                    <input
                      type="email"
                      value={profileData.email}
                      onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t('phone')} {t('number')} *
                    </label>
                    <input
                      type="tel"
                      value={profileData.phone}
                      onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t('aadhaar')} {t('number')}
                    </label>
                    <input
                      type="text"
                      value={profileData.aadhaar}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-gray-100 cursor-not-allowed"
                      disabled
                      title="Aadhaar number cannot be changed"
                    />
                    <p className="text-xs text-gray-500 mt-1">{t('aadhaar')} {t('cannot')} {t('be')} {t('changed')}</p>
                  </div>

                  <div className="flex space-x-3 mt-6">
                    <button
                      type="submit"
                      disabled={updating}
                      className={`flex-1 py-3 rounded-lg font-semibold transition-colors ${
                        updating 
                          ? 'bg-gray-400 cursor-not-allowed' 
                          : 'bg-blue-600 hover:bg-blue-700'
                      } text-white`}
                    >
                      {updating ? t('updating') : t('update')} {t('profile')}
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handlePasswordChange} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t('current')} {t('password')} *
                    </label>
                    <input
                      type="password"
                      value={passwordData.currentPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t('new')} {t('password')} *
                    </label>
                    <input
                      type="password"
                      value={passwordData.newPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                      minLength="6"
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">{t('minimum')} 6 {t('characters')}</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t('confirm')} {t('new')} {t('password')} *
                    </label>
                    <input
                      type="password"
                      value={passwordData.confirmPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                      minLength="6"
                      required
                    />
                  </div>

                  <div className="flex space-x-3 mt-6">
                    <button
                      type="submit"
                      disabled={updating}
                      className={`flex-1 py-3 rounded-lg font-semibold transition-colors ${
                        updating 
                          ? 'bg-gray-400 cursor-not-allowed' 
                          : 'bg-green-600 hover:bg-green-700'
                      } text-white`}
                    >
                      {updating ? t('changing') : t('change')} {t('password')}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
      
      {/* AI Chatbot Pro */}
      <ChatbotPro />
    </div>
  );
}

export default PatientDashboard;
