import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import { useLanguage } from '../../context/LanguageContext';
import { useTranslation } from '../../utils/translations';
import NotificationBell from '../../components/NotificationBell';
import EPrescription from '../../components/EPrescription';
import Chatbot from '../../components/Chatbot';

function DoctorDashboard() {
  const navigate = useNavigate();
  const { user, logout, isAuthenticated } = useAuth();
  const { language } = useLanguage();
  const { t } = useTranslation(language);
  const [patientQueue, setPatientQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [availability, setAvailability] = useState('available');
  const [doctorData, setDoctorData] = useState(null);

  // Name transliteration helper for Tamil
  const transliterateName = (name) => {
    if (!name || language !== 'ta') return name;
    
    const tamilMap = {
      'vishnu': 'விஷ்ணு',
      'harish': 'ஹரிஷ்',
      'sudhan': 'சுதன்',
      'kumar': 'குமார்',
      'prasanth': 'பிரசாந்த்',
      'loganathan': 'லோகநாதன்',
      'raj': 'ராஜ்',
      'priya': 'பிரியா',
      'arun': 'அருண்',
      'deepa': 'தீபா',
      'ravi': 'ரவி',
      'kavitha': 'கவிதா',
      'dr.': 'டாக்டர்',
      'mr.': 'திரு',
      'mrs.': 'திருமதி',
      'ms.': 'செல்வி'
    };

    let transliterated = name.toLowerCase();
    Object.entries(tamilMap).forEach(([eng, tamil]) => {
      transliterated = transliterated.replace(new RegExp(eng, 'gi'), tamil);
    });
    
    return transliterated.split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  useEffect(() => {
    // Check if user is authenticated and is a doctor
    if (!isAuthenticated || !user) {
      navigate('/doctor/login');
      return;
    }

    if (user.role !== 'doctor') {
      alert('Access denied. Please login as a doctor.');
      logout();
      navigate('/');
      return;
    }

    fetchDoctorData();
    fetchAppointments();
  }, [isAuthenticated, user, navigate, logout]);

  const fetchDoctorData = async () => {
    try {
      const response = await api.get('/doctor/auth/me');
      setDoctorData(response.data);
      setAvailability(response.data.status || 'available');
    } catch (error) {
      console.error('Error fetching doctor data:', error);
    }
  };

  const fetchAppointments = async () => {
    try {
      const response = await api.get('/appointments/doctor-queue');
      console.log('📋 Doctor queue data:', response.data);
      console.log('📊 Total appointments:', response.data.length);
      
      const today = new Date().toISOString().split('T')[0];
      const todayAppointments = response.data.filter(p => {
        const aptDate = p.date || p.appointmentDate;
        return aptDate?.split('T')[0] === today;
      });
      console.log('📅 Today\'s appointments:', todayAppointments.length);
      console.log('📅 Today\'s date:', today);
      
      setPatientQueue(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching appointments:', error);
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const updatePatientStatus = async (id, newStatus) => {
    try {
      // If completing appointment, warn if no prescription exists
      if (newStatus === 'completed') {
        const confirmComplete = window.confirm(
          '⚠️ Important: Have you created a prescription for this patient?\n\n' +
          'The prescription will be emailed to the patient automatically.\n\n' +
          'If you haven\'t created a prescription yet:\n' +
          '1. Cancel this action\n' +
          '2. Use the "E-Prescription" section below to create one\n' +
          '3. Select this patient and appointment\n' +
          '4. Then click Complete again\n\n' +
          'Click OK to complete anyway, or Cancel to go back.'
        );
        
        if (!confirmComplete) {
          return;
        }
      }
      
      await api.put(`/appointments/${id}`, { status: newStatus });
      fetchAppointments();
      
      if (newStatus === 'completed') {
        alert('✅ Appointment completed successfully!\n\nNotifications sent to:\n• Admin team\n• Patient (prescription email if available)');
      }
    } catch (error) {
      console.error('Error updating appointment:', error);
      alert('❌ Failed to update appointment status. Please try again.');
    }
  };

  const skipPatient = async (id) => {
    try {
      await api.put(`/appointments/${id}`, { queuePosition: 999 });
      fetchAppointments();
    } catch (error) {
      console.error('Error skipping patient:', error);
    }
  };

  const handleAvailabilityChange = async (newStatus) => {
    try {
      setAvailability(newStatus);
      await api.put('/doctor/auth/status', { status: newStatus });
      console.log('✅ Availability updated to:', newStatus);
    } catch (error) {
      console.error('Error updating availability:', error);
      // Revert on error
      setAvailability(availability);
      alert('Failed to update availability. Please try again.');
    }
  };

  const generateReport = async (reportType) => {
    try {
      const today = new Date().toISOString().split('T')[0];
      let startDate = '';
      let endDate = '';
      let reportName = '';

      switch(reportType) {
        case 'daily': {
          startDate = today;
          endDate = today;
          reportName = 'daily';
          break;
        }
        case 'weekly': {
          const weekAgo = new Date();
          weekAgo.setDate(weekAgo.getDate() - 7);
          startDate = weekAgo.toISOString().split('T')[0];
          endDate = today;
          reportName = 'weekly';
          break;
        }
        case 'monthly': {
          const monthAgo = new Date();
          monthAgo.setMonth(monthAgo.getMonth() - 1);
          startDate = monthAgo.toISOString().split('T')[0];
          endDate = today;
          reportName = 'monthly';
          break;
        }
        case 'custom': {
          // For custom, get all data - no date filters
          startDate = '';
          endDate = '';
          reportName = 'all-time';
          break;
        }
        default:
          return;
      }

      // Build query string with doctor filter
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      if (user?._id) params.append('doctor', user._id);

      const url = `http://localhost:5000/api/reports/appointments/excel?${params.toString()}`;

      // Download Excel report
      const response = await api.get(url, {
        responseType: 'blob'
      });

      // Create download link
      const blob = new Blob([response.data], { 
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
      });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      
      // Set filename
      const timestamp = new Date().toISOString().split('T')[0];
      link.download = `doctor-${reportName}-report-${timestamp}.xlsx`;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);

      console.log(`✅ ${reportName} Excel report downloaded successfully`);
    } catch (error) {
      console.error('❌ Error generating report:', error);
      alert('Failed to generate report. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">{t('loading')}</p>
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
            <h1 className="text-2xl font-bold text-green-600">{t('doctor')} {t('dashboard')}</h1>
            <p className="text-gray-600 text-sm">{transliterateName(user?.name)} - {t(user?.specialization?.toLowerCase().replace(/\s+/g, ''))}</p>
          </div>
          <div className="flex items-center space-x-4">
            <NotificationBell />
            <button
              onClick={handleLogout}
              className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors"
            >
              {t('logout')}
            </button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-6 py-8">
        {/* Stats */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">{t('todayAppointments')}</p>
                <p className="text-3xl font-bold text-gray-800">
                  {patientQueue.filter(p => {
                    const today = new Date().toISOString().split('T')[0];
                    return (p.date || p.appointmentDate)?.split('T')[0] === today;
                  }).length}
                </p>
              </div>
              <div className="bg-blue-100 p-3 rounded-full">
                <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">{t('queuePosition')}</p>
                <p className="text-3xl font-bold text-gray-800">{patientQueue.filter(p => p.status === 'waiting').length}</p>
              </div>
              <div className="bg-yellow-100 p-3 rounded-full">
                <svg className="w-8 h-8 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">{t('completed')}</p>
                <p className="text-3xl font-bold text-gray-800">{patientQueue.filter(p => p.status === 'completed').length}</p>
              </div>
              <div className="bg-green-100 p-3 rounded-full">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Availability Status */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h3 className="text-xl font-bold text-gray-800 mb-4">{t('availability')}</h3>
          <div className="flex items-center space-x-4">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input 
                type="radio" 
                name="status" 
                className="text-green-600" 
                checked={availability === 'available'}
                onChange={() => handleAvailabilityChange('available')}
              />
              <span className="text-gray-700">{t('available')}</span>
            </label>
            <label className="flex items-center space-x-2 cursor-pointer">
              <input 
                type="radio" 
                name="status" 
                className="text-red-600" 
                checked={availability === 'busy'}
                onChange={() => handleAvailabilityChange('busy')}
              />
              <span className="text-gray-700">{t('busy')}</span>
            </label>
            <label className="flex items-center space-x-2 cursor-pointer">
              <input 
                type="radio" 
                name="status" 
                className="text-gray-600" 
                checked={availability === 'on-break'}
                onChange={() => handleAvailabilityChange('on-break')}
              />
              <span className="text-gray-700">{t('onBreak')}</span>
            </label>
          </div>
        </div>

        {/* E-Prescription Section */}
        <div className="mb-8">
          <EPrescription />
        </div>

        {/* Analytics & Reports */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h3 className="text-xl font-bold text-gray-800 mb-6">{t('analyticsReports')}</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <button 
              onClick={() => generateReport('daily')}
              className="bg-green-600 text-white py-4 rounded-lg hover:bg-green-700 transition-colors font-semibold flex items-center justify-center space-x-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span>{t('dailyReport')}</span>
            </button>
            <button 
              onClick={() => generateReport('weekly')}
              className="bg-green-600 text-white py-4 rounded-lg hover:bg-green-700 transition-colors font-semibold flex items-center justify-center space-x-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span>{t('weeklyReport')}</span>
            </button>
            <button 
              onClick={() => generateReport('monthly')}
              className="bg-green-600 text-white py-4 rounded-lg hover:bg-green-700 transition-colors font-semibold flex items-center justify-center space-x-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span>{t('monthlyReport')}</span>
            </button>
            <button 
              onClick={() => generateReport('custom')}
              className="bg-green-600 text-white py-4 rounded-lg hover:bg-green-700 transition-colors font-semibold flex items-center justify-center space-x-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span>{t('customReport')}</span>
            </button>
          </div>
        </div>

        {/* Patient Queue */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-6">{t('myQueue')}</h3>
          {patientQueue.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500 text-lg">{t('noPatients')}</p>
              <p className="text-gray-400 text-sm mt-2">{t('noAppointmentsScheduled')}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {patientQueue.map((appointment) => (
                <div
                  key={appointment._id}
                  className={`border rounded-lg p-4 ${
                    appointment.status === 'completed' ? 'bg-gray-50 opacity-60' : 'bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="bg-green-100 w-12 h-12 rounded-full flex items-center justify-center">
                        <span className="text-green-600 font-bold">{appointment.tokenNumber}</span>
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-800">{transliterateName(appointment.patient?.name)}</h4>
                        <p className="text-gray-600 text-sm">{new Date(appointment.date || appointment.appointmentDate).toLocaleDateString()} - {appointment.timeSlot}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {appointment.status === 'scheduled' && (
                        <>
                          <button
                            onClick={() => updatePatientStatus(appointment._id, 'waiting')}
                            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm"
                          >
                            {t('waiting')}
                          </button>
                        </>
                      )}
                      {appointment.status === 'waiting' && (
                        <>
                          <button
                            onClick={() => updatePatientStatus(appointment._id, 'in-progress')}
                            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm"
                          >
                            {t('inProgress')}
                          </button>
                          <button
                            onClick={() => skipPatient(appointment._id)}
                            className="bg-yellow-600 text-white px-4 py-2 rounded-lg hover:bg-yellow-700 text-sm"
                          >
                            {t('skip')}
                          </button>
                        </>
                      )}
                      {appointment.status === 'in-progress' && (
                        <button
                          onClick={() => updatePatientStatus(appointment._id, 'completed')}
                          className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 text-sm flex items-center space-x-1"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          <span>{t('complete')}</span>
                        </button>
                      )}
                      {appointment.status === 'completed' && (
                        <span className="text-green-600 font-semibold flex items-center space-x-1">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <span>{t('completed')}</span>
                        </span>
                      )}
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        appointment.status === 'scheduled' ? 'bg-purple-100 text-purple-800' :
                        appointment.status === 'waiting' ? 'bg-yellow-100 text-yellow-800' :
                        appointment.status === 'in-progress' ? 'bg-blue-100 text-blue-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        {appointment.status === 'scheduled' ? t('scheduled') :
                         appointment.status === 'waiting' ? t('waiting') :
                         appointment.status === 'in-progress' ? t('inProgress') :
                         t('completed')}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      
      {/* AI Chatbot */}
      <Chatbot />
    </div>
  );
}

export default DoctorDashboard;
