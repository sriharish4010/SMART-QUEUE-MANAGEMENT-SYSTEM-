import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import { useLanguage } from '../../context/LanguageContext';
import { useTranslation } from '../../utils/translations';
import AdminLocationMap from '../../components/AdminLocationMap';
import AdminStatisticsOverview from '../../components/AdminStatisticsOverview';
import ReportGenerator from '../../components/ReportGenerator';
import MessageMonitoring from '../../components/MessageMonitoring';
import TokenManagement from '../../components/TokenManagement';
import AdminPrescriptions from '../../components/AdminPrescriptions';
import CurrentTime from '../../components/CurrentTime';
import Chatbot from '../../components/Chatbot';

function AdminDashboard() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { language } = useLanguage();
  const { t } = useTranslation(language);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [showManualSkipModal, setShowManualSkipModal] = useState(false);
  const [manualSkipForm, setManualSkipForm] = useState({
    skipType: 'single', // 'single' or 'multiple'
    selectedDoctor: '',
    selectedTokens: [], // For multiple selection
    singleToken: '', // For single selection
    reason: ''
  });
  const [showReallocateModal, setShowReallocateModal] = useState(false);
  const [selectedSkippedAppointment, setSelectedSkippedAppointment] = useState(null);
  const [stats, setStats] = useState({
    totalPatients: 0,
    totalDoctors: 0,
    todayAppointments: 0,
    activeQueues: 0
  });
  const [showManualTokenModal, setShowManualTokenModal] = useState(false);
  const [isSubmittingManualToken, setIsSubmittingManualToken] = useState(false);
  const [manualTokenForm, setManualTokenForm] = useState({
    patientName: '',
    patientPhone: '',
    patientEmail: '',
    doctorId: '',
    appointmentTime: '',
    appointmentDate: '',
    reason: 'manual_entry',
    priority: 'normal'
  });

  useEffect(() => {
    // Check if user is authenticated and is admin
    if (!isAuthenticated || !user) {
      navigate('/admin/login');
      return;
    }

    if (user.role !== 'admin') {
      alert(t('accessDeniedAdminPrivileges'));
      navigate('/');
      return;
    }

    fetchAllData();
  }, [isAuthenticated, user, navigate]);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      const [doctorsRes, patientsRes, appointmentsRes] = await Promise.all([
        api.get('/doctor/auth'),
        api.get('/patient/auth'),
        api.get('/appointments/all')
      ]);

      setDoctors(doctorsRes.data || []);
      setPatients(patientsRes.data || []);
      setAppointments(appointmentsRes.data || []);

      // Calculate stats
      const today = new Date().toISOString().split('T')[0];
      const todayAppointments = (appointmentsRes.data || []).filter(apt => {
        // The backend uses 'date' field, not 'appointmentDate'
        const aptDate = apt.date || apt.appointmentDate;
        return aptDate?.split('T')[0] === today;
      }).length;
      
      const activeQueues = (appointmentsRes.data || []).filter(apt => 
        apt.status === 'waiting' || apt.status === 'in-progress'
      ).length;

      setStats({
        totalPatients: patientsRes.data?.length || 0,
        totalDoctors: doctorsRes.data?.length || 0,
        todayAppointments,
        activeQueues
      });
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  const handleManualSkip = async () => {
    try {
      if (manualSkipForm.skipType === 'single') {
        if (!manualSkipForm.singleToken || !manualSkipForm.reason) {
          alert(t('pleaseSelectTokenAndReason'));
          return;
        }

        const token = localStorage.getItem('token');
        const response = await api.put(
          `/appointments/manual-skip`,
          {
            tokenNumber: manualSkipForm.singleToken,
            reason: manualSkipForm.reason
          },
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );

        if (response.data.success) {
          alert(t('tokenSkippedSuccessfully'));
          setShowManualSkipModal(false);
          setManualSkipForm({ 
            skipType: 'single', 
            selectedDoctor: '', 
            selectedTokens: [], 
            singleToken: '', 
            reason: '' 
          });
          fetchAllData();
        }
      } else {
        // Multiple tokens
        if (manualSkipForm.selectedTokens.length === 0 || !manualSkipForm.reason) {
          alert(t('pleaseSelectAtLeastOneToken'));
          return;
        }

        const token = localStorage.getItem('token');
        const response = await api.put(
          `/appointments/manual-skip-multiple`,
          {
            tokenNumbers: manualSkipForm.selectedTokens,
            reason: manualSkipForm.reason
          },
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );

        if (response.data.success) {
          alert(t('tokensSkippedSuccessfully').replace('{count}', manualSkipForm.selectedTokens.length));
          setShowManualSkipModal(false);
          setManualSkipForm({ 
            skipType: 'single', 
            selectedDoctor: '', 
            selectedTokens: [], 
            singleToken: '', 
            reason: '' 
          });
          fetchAllData();
        }
      }
    } catch (error) {
      console.error('Error skipping token:', error);
      const errorMessage = error.response?.data?.message || error.message || t('failedToSkipToken');
      
      if (error.response?.status === 403) {
        alert(t('accessDeniedRefreshSession') + '\n\n' + errorMessage);
      } else {
        alert('❌ Error: ' + errorMessage);
      }
    }
  };

  const handleReallocateToken = async () => {
    try {
      if (!selectedSkippedAppointment) {
        alert(t('noAppointmentSelected'));
        return;
      }

      const token = localStorage.getItem('token');
      const response = await api.put(
        `/appointments/reallocate-token/${selectedSkippedAppointment._id}`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        alert(t('newTokenAllocated').replace('{tokenNumber}', response.data.newTokenNumber).replace('{timeSlot}', response.data.timeSlot));
        setShowReallocateModal(false);
        setSelectedSkippedAppointment(null);
        fetchAllData(); // Refresh data
      }
    } catch (error) {
      console.error('Error reallocating token:', error);
      alert(error.response?.data?.message || t('failedToReallocateToken'));
    }
  };

  const handleManualTokenSubmit = async (e) => {
    e.preventDefault();
    setIsSubmittingManualToken(true);
    
    try {
      // Validate required fields
      if (!manualTokenForm.patientName || !manualTokenForm.patientPhone || !manualTokenForm.doctorId || !manualTokenForm.appointmentDate || !manualTokenForm.appointmentTime) {
        alert('Please fill in all required fields');
        return;
      }

      // First create/get patient
      let patientData = {
        name: manualTokenForm.patientName,
        phone: manualTokenForm.patientPhone,
        email: manualTokenForm.patientEmail || `${manualTokenForm.patientPhone}@manual.local`,
        password: '123456', // Default password for manual entries
        dateOfBirth: '1990-01-01', // Default DOB
        address: 'Manual Entry',
        emergencyContact: manualTokenForm.patientPhone
      };

      // Try to create patient (will fail if already exists)
      try {
        await api.post('/patient/auth/signup', patientData);
      } catch (err) {
        // Patient might already exist, continue with appointment creation
        console.log('Patient might already exist, continuing...');
      }

      // Get patient by phone to get ID
      const patientResponse = await api.get(`/patient/auth/phone/${manualTokenForm.patientPhone}`);
      const patient = patientResponse.data;

      // Create appointment
      const appointmentData = {
        patientId: patient._id,
        doctorId: manualTokenForm.doctorId,
        date: manualTokenForm.appointmentDate,
        time: manualTokenForm.appointmentTime,
        reason: manualTokenForm.reason || 'Manual entry - walk-in patient',
        status: 'waiting',
        isManualEntry: true,
        priority: manualTokenForm.priority || 'normal'
      };

      const response = await api.post('/appointments', appointmentData);
      
      // Show success message with token number
      const tokenNumber = response.data.tokenNumber || response.data.appointment?.tokenNumber;
      alert(`✅ Token created successfully!\n\nToken Number: ${tokenNumber}\nPatient: ${manualTokenForm.patientName}\nDoctor: ${doctors.find(d => d._id === manualTokenForm.doctorId)?.name}\nDate: ${manualTokenForm.appointmentDate}\nTime: ${manualTokenForm.appointmentTime}`);
      
      // Reset form and close modal
      setManualTokenForm({
        patientName: '',
        patientPhone: '',
        patientEmail: '',
        doctorId: '',
        appointmentTime: '',
        appointmentDate: '',
        reason: 'manual_entry',
        priority: 'normal'
      });
      
      setShowManualTokenModal(false);
      fetchAllData(); // Refresh data to show new appointment
      
    } catch (error) {
      console.error('Error creating manual token:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to create token. Please try again.';
      alert(`❌ Error: ${errorMessage}`);
    } finally {
      setIsSubmittingManualToken(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-md">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-red-600">{t('admin')} {t('dashboard')}</h1>
          <button
            onClick={handleLogout}
            className="bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700 transition-colors"
          >
            {t('logout')}
          </button>
        </div>
      </header>

      <div className="container mx-auto px-6 py-8">
        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">{t('totalPatients')}</p>
                <p className="text-3xl font-bold text-gray-800">{stats.totalPatients}</p>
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
                <p className="text-gray-600 text-sm">{t('totalDoctors')}</p>
                <p className="text-3xl font-bold text-gray-800">{stats.totalDoctors}</p>
              </div>
              <div className="bg-green-100 p-3 rounded-full">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">{t('todayAppointments')}</p>
                <p className="text-3xl font-bold text-gray-800">{stats.todayAppointments}</p>
              </div>
              <div className="bg-yellow-100 p-3 rounded-full">
                <svg className="w-8 h-8 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">{t('activeQueues')}</p>
                <p className="text-3xl font-bold text-gray-800">{stats.activeQueues}</p>
              </div>
              <div className="bg-purple-100 p-3 rounded-full">
                <svg className="w-8 h-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-md mb-6">
          <div className="border-b">
            <div className="flex overflow-x-auto">
              {['overview', 'statistics', 'locations', 'messages', 'tokens', 'manual-tokens', 'prescriptions', 'doctors', 'patients', 'skipped', 'reports'].map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-6 py-3 font-medium capitalize whitespace-nowrap ${
                    activeTab === tab
                      ? 'border-b-2 border-red-600 text-red-600'
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  {tab === 'locations' ? '📍 ' + t('locations') : 
                   tab === 'statistics' ? '📊 ' + t('statistics') : 
                   tab === 'messages' ? '📨 ' + t('messages') :
                   tab === 'tokens' ? '🎟️ ' + t('tokens') :
                   tab === 'manual-tokens' ? '🎫 Manual Tokens' :
                   tab === 'prescriptions' ? '💊 ' + t('prescriptions') :
                   tab === 'skipped' ? '⏭️ ' + t('skipped') :
                   tab === 'reports' ? '📄 ' + t('reports') : t(tab)}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6">
            {activeTab === 'overview' && (
              <div>
                <h3 className="text-xl font-bold text-gray-800 mb-4">{t('systemOverview')}</h3>
                <p className="text-gray-600">{t('manageHospitalOps')}</p>
                <div className="mt-6 space-y-4">
                  <div className="border-l-4 border-blue-500 pl-4">
                    <h4 className="font-semibold text-gray-800">{t('realTimeQueueMonitoring')}</h4>
                    <p className="text-gray-600 text-sm">{t('trackAllQueues')}</p>
                  </div>
                  <div className="border-l-4 border-green-500 pl-4">
                    <h4 className="font-semibold text-gray-800">{t('doctorManagement')}</h4>
                    <p className="text-gray-600 text-sm">{t('manageDoctorProfiles')}</p>
                  </div>
                  <div className="border-l-4 border-yellow-500 pl-4">
                    <h4 className="font-semibold text-gray-800">{t('patientRecords')}</h4>
                    <p className="text-gray-600 text-sm">{t('viewPatientInfo')}</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'statistics' && (
              <AdminStatisticsOverview />
            )}

            {activeTab === 'locations' && (
              <AdminLocationMap />
            )}

            {activeTab === 'messages' && (
              <MessageMonitoring />
            )}

            {activeTab === 'tokens' && (
              <TokenManagement />
            )}

            {activeTab === 'manual-tokens' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-bold text-gray-800">{t('manualTokenManagement')}</h3>
                  <button
                    onClick={() => setShowManualTokenModal(true)}
                    className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    {t('createManualToken')}
                  </button>
                </div>

                <div className="bg-white rounded-lg border p-6">
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <h4 className="font-semibold text-blue-800 mb-2">{t('walkInPatients')}</h4>
                      <p className="text-blue-600 text-sm">{t('createTokensForPatientsWithoutAppointments')}</p>
                    </div>
                    
                    <div className="bg-green-50 p-4 rounded-lg">
                      <h4 className="font-semibold text-green-800 mb-2">{t('emergencyCases')}</h4>
                      <p className="text-green-600 text-sm">{t('priorityTokensForUrgentSituations')}</p>
                    </div>
                    
                    <div className="bg-orange-50 p-4 rounded-lg">
                      <h4 className="font-semibold text-orange-800 mb-2">{t('systemBackup')}</h4>
                      <p className="text-orange-600 text-sm">{t('manualBackupWhenSystemsDown')}</p>
                    </div>
                  </div>

                  <div className="mt-8">
                    <h4 className="font-semibold text-gray-800 mb-4">{t('recentManualTokens')}</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('tokenNumber')}</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('patient')}</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('doctor')}</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('time')}</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('status')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {appointments
                            .filter(apt => apt.isManualEntry)
                            .slice(0, 10)
                            .map(appointment => {
                              const doctor = doctors.find(d => d._id === appointment.doctorId);
                              return (
                                <tr key={appointment._id}>
                                  <td className="px-4 py-3 text-sm font-medium text-gray-800">#{appointment.tokenNumber}</td>
                                  <td className="px-4 py-3 text-sm text-gray-600">{appointment.patientName}</td>
                                  <td className="px-4 py-3 text-sm text-gray-600">{doctor?.name || 'N/A'}</td>
                                  <td className="px-4 py-3 text-sm text-gray-600">
                                    {new Date(appointment.date).toLocaleDateString()} {appointment.time}
                                  </td>
                                  <td className="px-4 py-3 text-sm">
                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                      appointment.status === 'waiting' ? 'bg-yellow-100 text-yellow-800' :
                                      appointment.status === 'completed' ? 'bg-green-100 text-green-800' :
                                      appointment.status === 'in-progress' ? 'bg-blue-100 text-blue-800' :
                                      'bg-gray-100 text-gray-800'
                                    }`}>
                                      {appointment.status}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                      {appointments.filter(apt => apt.isManualEntry).length === 0 && (
                        <div className="text-center py-8 text-gray-500">
                          {t('noManualTokensCreatedYet')}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'prescriptions' && (
              <AdminPrescriptions />
            )}

            {activeTab === 'doctors' && (
              <div>
                <h3 className="text-xl font-bold text-gray-800 mb-4">{t('doctorManagement')}</h3>
                {loading ? (
                  <div className="flex justify-center items-center py-8">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
                  </div>
                ) : doctors.length === 0 ? (
                  <p className="text-gray-600 text-center py-8">{t('noDoctorsRegistered')}</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('name')}</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('specialization')}</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('experience')}</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('contact')}</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('status')}</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('actions')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {doctors.map(doctor => (
                          <tr key={doctor._id}>
                            <td className="px-4 py-3 text-sm text-gray-800">{doctor.name}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{doctor.specialization}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{doctor.experience} {t('years')}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{doctor.contact}</td>
                            <td className="px-4 py-3 text-sm">
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                doctor.status === 'available' ? 'bg-green-100 text-green-800' :
                                doctor.status === 'busy' ? 'bg-red-100 text-red-800' :
                                doctor.status === 'on-break' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {doctor.status || 'available'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm">
                              <button
                                onClick={() => setSelectedDoctor(doctor._id)}
                                className="bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 transition-colors text-xs"
                              >
                                {t('viewPatients')}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {/* Doctor Patients Modal */}
                    {selectedDoctor && (
                      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
                          <div className="bg-red-600 text-white px-6 py-4 flex justify-between items-center">
                            <h4 className="text-lg font-bold">
                              {t('patientsFor')} {doctors.find(d => d._id === selectedDoctor)?.name}
                            </h4>
                            <button
                              onClick={() => setSelectedDoctor('')}
                              className="text-white hover:text-gray-200 text-2xl font-bold"
                            >
                              ×
                            </button>
                          </div>
                          <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
                            {(() => {
                              // Get unique patients who have appointments with this doctor
                              const doctorAppointments = appointments.filter(
                                apt => apt.doctor?._id === selectedDoctor || apt.doctor === selectedDoctor
                              );
                              const patientIds = [...new Set(doctorAppointments.map(
                                apt => apt.patient?._id || apt.patient
                              ))];
                              const doctorPatients = patients.filter(p => patientIds.includes(p._id));

                              if (doctorPatients.length === 0) {
                                return (
                                  <p className="text-gray-600 text-center py-8">
                                    {t('noAppointmentsWithDoctor')}
                                  </p>
                                );
                              }

                              return (
                                <div>
                                  <p className="text-gray-600 mb-4">
                                    {t('totalPatientsCount')} <span className="font-bold">{doctorPatients.length}</span>
                                  </p>
                                  <div className="overflow-x-auto">
                                    <table className="w-full">
                                      <thead className="bg-gray-50">
                                        <tr>
                                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('name')}</th>
                                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('age')}</th>
                                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('gender')}</th>
                                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('contact')}</th>
                                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('location')}</th>
                                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('appointments')}</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-gray-200">
                                        {doctorPatients.map(patient => {
                                          const patientApts = doctorAppointments.filter(
                                            apt => (apt.patient?._id || apt.patient) === patient._id
                                          );
                                          return (
                                            <tr key={patient._id}>
                                              <td className="px-4 py-3 text-sm text-gray-800">{patient.name}</td>
                                              <td className="px-4 py-3 text-sm text-gray-600">{patient.age}</td>
                                              <td className="px-4 py-3 text-sm text-gray-600">{patient.gender}</td>
                                              <td className="px-4 py-3 text-sm text-gray-600">{patient.phone}</td>
                                              <td className="px-4 py-3 text-sm text-gray-600">{patient.place}</td>
                                              <td className="px-4 py-3 text-sm text-gray-600">
                                                {patientApts.length} {patientApts.length === 1 ? t('appointment') : t('appointments')}
                                              </td>
                                            </tr>
                                          );
                                        })}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'patients' && (
              <div>
                <h3 className="text-xl font-bold text-gray-800 mb-4">{t('patientRecords')}</h3>
                {loading ? (
                  <div className="flex justify-center items-center py-8">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
                  </div>
                ) : patients.length === 0 ? (
                  <p className="text-gray-600 text-center py-8">{t('noPatientsRegistered')}</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('name')}</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('age')}</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('gender')}</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Aadhaar Number</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('contact')}</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('location')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {patients.map(patient => (
                          <tr key={patient._id}>
                            <td className="px-4 py-3 text-sm text-gray-800">{patient.name}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{patient.age}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{patient.gender}</td>
                            <td className="px-4 py-3 text-sm text-gray-600 font-mono">
                              {patient.aadhaarNumber ? (
                                <>
                                  {patient.aadhaarNumber.substring(0, 4)} **** {patient.aadhaarNumber.substring(8)}
                                  {patient.kycVerified && (
                                    <span className="ml-2 text-green-600" title="KYC Verified">✓</span>
                                  )}
                                </>
                              ) : (
                                <span className="text-gray-400 italic">Not provided</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600">{patient.phone}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{patient.place}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'skipped' && (
              <div>
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-gray-800">{t('skippedPatients')}</h3>
                    <p className="text-gray-600 text-sm">{t('patientsWhoseAppointments')}</p>
                  </div>
                  <button
                    onClick={() => setShowManualSkipModal(true)}
                    className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition-colors flex items-center gap-2"
                  >
                    <span className="text-xl">➕</span>
                    {t('manualSkipToken')}
                  </button>
                </div>
                {loading ? (
                  <div className="flex justify-center items-center py-8">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
                  </div>
                ) : (() => {
                  const skippedAppointments = appointments.filter(
                    apt => apt.skippedReason || apt.locationCheckResult === 'too_far'
                  );
                  
                  if (skippedAppointments.length === 0) {
                    return (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-8 text-center">
                        <div className="text-6xl mb-4">✅</div>
                        <p className="text-green-800 text-lg font-medium">{t('noSkippedPatients')}</p>
                        <p className="text-green-600 text-sm mt-2">{t('allPatientsWithinRange')}</p>
                      </div>
                    );
                  }

                  return (
                    <div>
                      <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-4">
                        <p className="text-orange-800">
                          <span className="font-bold">{skippedAppointments.length}</span> {t('appointmentSkipped')}
                        </p>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('token')}</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('patient')}</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('doctor')}</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('date')}</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('time')}</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('reason')}</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('distance')}</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('status')}</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('actions')}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200">
                            {skippedAppointments.map(apt => (
                              <tr key={apt._id} className="hover:bg-gray-50">
                                <td className="px-4 py-3 text-sm font-medium text-gray-800">{apt.tokenNumber}</td>
                                <td className="px-4 py-3 text-sm text-gray-800">
                                  {apt.patient?.name || 'N/A'}
                                  <div className="text-xs text-gray-500">{apt.patient?.phone}</div>
                                </td>
                                <td className="px-4 py-3 text-sm text-gray-600">
                                  {apt.doctor?.name || 'N/A'}
                                  <div className="text-xs text-gray-500">{apt.doctor?.specialization}</div>
                                </td>
                                <td className="px-4 py-3 text-sm text-gray-600">
                                  {new Date(apt.date).toLocaleDateString()}
                                </td>
                                <td className="px-4 py-3 text-sm text-gray-600">{apt.timeSlot}</td>
                                <td className="px-4 py-3 text-sm">
                                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                                    {apt.skippedReason || t('tooFarFromHospital')}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-sm text-gray-600">
                                  {apt.locationCheckDistance 
                                    ? `${(apt.locationCheckDistance / 1000).toFixed(2)} km`
                                    : 'N/A'}
                                </td>
                                <td className="px-4 py-3 text-sm">
                                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                    apt.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                                    apt.status === 'scheduled' ? 'bg-blue-100 text-blue-800' :
                                    'bg-gray-100 text-gray-800'
                                  }`}>
                                    {apt.status.toUpperCase()}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-sm">
                                  <button
                                    onClick={() => {
                                      setSelectedSkippedAppointment(apt);
                                      setShowReallocateModal(true);
                                    }}
                                    className="bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700 transition-colors text-xs font-medium"
                                  >
                                    🔄 {t('reallocate')}
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {activeTab === 'reports' && (
              <ReportGenerator />
            )}
          </div>
        </div>
      </div>

      {/* Manual Skip Token Modal */}
      {showManualSkipModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="bg-orange-600 text-white px-6 py-4 flex justify-between items-center rounded-t-lg sticky top-0">
              <h4 className="text-lg font-bold">{t('manualSkipToken')}</h4>
              <button
                onClick={() => {
                  setShowManualSkipModal(false);
                  setManualSkipForm({ 
                    skipType: 'single', 
                    selectedDoctor: '', 
                    selectedTokens: [], 
                    singleToken: '', 
                    reason: '' 
                  });
                }}
                className="text-white hover:text-gray-200 text-2xl font-bold"
              >
                ×
              </button>
            </div>
            <div className="p-6">
              <p className="text-gray-600 mb-4">
                {t('manuallySkipPatientTokens')}
              </p>
              
              <div className="space-y-4">
                {/* Skip Type Radio Buttons */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('skipType')} *
                  </label>
                  <div className="flex gap-4">
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="radio"
                        name="skipType"
                        value="single"
                        checked={manualSkipForm.skipType === 'single'}
                        onChange={(e) => setManualSkipForm(prev => ({ 
                          ...prev, 
                          skipType: e.target.value,
                          selectedTokens: [],
                          singleToken: ''
                        }))}
                        className="mr-2 w-4 h-4 text-orange-600"
                      />
                      <span className="text-gray-700">{t('singleToken')}</span>
                    </label>
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="radio"
                        name="skipType"
                        value="multiple"
                        checked={manualSkipForm.skipType === 'multiple'}
                        onChange={(e) => setManualSkipForm(prev => ({ 
                          ...prev, 
                          skipType: e.target.value,
                          selectedTokens: [],
                          singleToken: ''
                        }))}
                        className="mr-2 w-4 h-4 text-orange-600"
                      />
                      <span className="text-gray-700">{t('multipleTokens')}</span>
                    </label>
                  </div>
                </div>

                {/* Doctor Selection with Name and Specialization */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('selectDoctor')} *
                  </label>
                  <select
                    value={manualSkipForm.selectedDoctor}
                    onChange={(e) => setManualSkipForm(prev => ({ 
                      ...prev, 
                      selectedDoctor: e.target.value,
                      selectedTokens: [],
                      singleToken: ''
                    }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="">-- {t('selectDoctor')} --</option>
                    {doctors.map(doctor => (
                      <option key={doctor._id} value={doctor._id}>
                        {doctor.name} - {doctor.specialization}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Token Selection based on doctor */}
                {manualSkipForm.selectedDoctor && (() => {
                  const doctorAppointments = appointments.filter(apt => 
                    (apt.doctor?._id === manualSkipForm.selectedDoctor || apt.doctor === manualSkipForm.selectedDoctor) &&
                    (apt.status === 'scheduled' || apt.status === 'waiting')
                  ).sort((a, b) => parseInt(a.tokenNumber) - parseInt(b.tokenNumber));

                  if (doctorAppointments.length === 0) {
                    return (
                      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                        <p className="text-yellow-800 text-sm">
                          {t('noActiveAppointmentsFound')}
                        </p>
                      </div>
                    );
                  }

                  if (manualSkipForm.skipType === 'single') {
                    return (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('selectPatientToken')} *
                        </label>
                        <select
                          value={manualSkipForm.singleToken}
                          onChange={(e) => setManualSkipForm(prev => ({ ...prev, singleToken: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                        >
                          <option value="">-- {t('selectToken')} --</option>
                          {doctorAppointments.map(apt => (
                            <option key={apt._id} value={apt.tokenNumber}>
                              {t('token')} #{apt.tokenNumber} - {apt.patient?.name} - [{apt.status}] ({apt.timeSlot})
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  } else {
                    return (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('selectPatientTokens')} *
                        </label>
                        <div className="border border-gray-300 rounded-lg p-3 max-h-64 overflow-y-auto">
                          {doctorAppointments.map(apt => (
                            <label key={apt._id} className="flex items-center p-2 hover:bg-gray-50 rounded cursor-pointer">
                              <input
                                type="checkbox"
                                checked={manualSkipForm.selectedTokens.includes(apt.tokenNumber)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setManualSkipForm(prev => ({
                                      ...prev,
                                      selectedTokens: [...prev.selectedTokens, apt.tokenNumber]
                                    }));
                                  } else {
                                    setManualSkipForm(prev => ({
                                      ...prev,
                                      selectedTokens: prev.selectedTokens.filter(t => t !== apt.tokenNumber)
                                    }));
                                  }
                                }}
                                className="mr-3 w-4 h-4 text-orange-600"
                              />
                              <div className="flex-1">
                                <span className="font-medium text-gray-800">{t('token')} #{apt.tokenNumber}</span>
                                <span className="text-gray-600 text-sm ml-2">
                                  - {apt.patient?.name}
                                </span>
                                <span className={`text-xs ml-2 px-2 py-0.5 rounded ${
                                  apt.status === 'scheduled' ? 'bg-blue-100 text-blue-700' :
                                  apt.status === 'waiting' ? 'bg-yellow-100 text-yellow-700' :
                                  apt.status === 'in-progress' ? 'bg-green-100 text-green-700' :
                                  'bg-gray-100 text-gray-700'
                                }`}>
                                  {apt.status}
                                </span>
                                <span className="text-gray-500 text-xs ml-2">
                                  ({apt.timeSlot})
                                </span>
                              </div>
                            </label>
                          ))}
                        </div>
                        {manualSkipForm.selectedTokens.length > 0 && (
                          <p className="text-sm text-orange-600 mt-2">
                            ✓ {manualSkipForm.selectedTokens.length} {t('tokensSelected')}
                          </p>
                        )}
                      </div>
                    );
                  }
                })()}

                {/* Reason for Skipping */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('reasonForSkipping')} *
                  </label>
                  <textarea
                    value={manualSkipForm.reason}
                    onChange={(e) => setManualSkipForm(prev => ({ ...prev, reason: e.target.value }))}
                    placeholder={t('enterReasonPlaceholder')}
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => {
                    setShowManualSkipModal(false);
                    setManualSkipForm({ 
                      skipType: 'single', 
                      selectedDoctor: '', 
                      selectedTokens: [], 
                      singleToken: '', 
                      reason: '' 
                    });
                  }}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
                >
                  {t('cancel')}
                </button>
                <button
                  onClick={handleManualSkip}
                  className="flex-1 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition font-medium"
                >
                  {manualSkipForm.skipType === 'single' ? t('skipToken') : t('skipTokens').replace('{count}', manualSkipForm.selectedTokens.length)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reallocate Token Modal */}
      {showReallocateModal && selectedSkippedAppointment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="bg-green-600 text-white px-6 py-4 flex justify-between items-center rounded-t-lg">
              <h4 className="text-lg font-bold">🔄 Reallocate Token</h4>
              <button
                onClick={() => {
                  setShowReallocateModal(false);
                  setSelectedSkippedAppointment(null);
                }}
                className="text-white hover:text-gray-200 text-2xl font-bold"
              >
                ×
              </button>
            </div>
            <div className="p-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                <h5 className="font-semibold text-blue-900 mb-2">Current Appointment Details:</h5>
                <div className="text-sm text-blue-800 space-y-1">
                  <p><strong>Patient:</strong> {selectedSkippedAppointment.patient?.name}</p>
                  <p><strong>Doctor:</strong> {selectedSkippedAppointment.doctor?.name}</p>
                  <p><strong>Old Token:</strong> {selectedSkippedAppointment.tokenNumber}</p>
                  <p><strong>Date:</strong> {new Date(selectedSkippedAppointment.date).toLocaleDateString()}</p>
                  <p><strong>Skip Reason:</strong> {selectedSkippedAppointment.skippedReason || 'Too far from hospital'}</p>
                </div>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                <p className="text-yellow-800 text-sm">
                  ⚠️ <strong>{t('note')}:</strong> {t('thisWillCreate')}
                </p>
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => {
                    setShowReallocateModal(false);
                    setSelectedSkippedAppointment(null);
                  }}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
                >
                  {t('cancel')}
                </button>
                <button
                  onClick={handleReallocateToken}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-medium"
                >
                  {t('confirmReallocation')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reallocate Token Modal */}
      {showReallocateModal && selectedSkippedAppointment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="bg-green-600 text-white px-6 py-4 flex justify-between items-center rounded-t-lg">
              <h4 className="text-lg font-bold">🔄 {t('reallocateToken')}</h4>
              <button
                onClick={() => {
                  setShowReallocateModal(false);
                  setSelectedSkippedAppointment(null);
                }}
                className="text-white hover:text-gray-200 text-2xl font-bold"
              >
                ×
              </button>
            </div>
            <div className="p-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                <h5 className="font-semibold text-blue-900 mb-2">{t('currentAppointmentDetails')}</h5>
                <div className="text-sm text-blue-800 space-y-1">
                  <p><strong>{t('patient')}:</strong> {selectedSkippedAppointment.patient?.name}</p>
                  <p><strong>{t('doctor')}:</strong> {selectedSkippedAppointment.doctor?.name}</p>
                  <p><strong>{t('oldToken')}:</strong> {selectedSkippedAppointment.tokenNumber}</p>
                  <p><strong>{t('date')}:</strong> {new Date(selectedSkippedAppointment.date).toLocaleDateString()}</p>
                  <p><strong>{t('skipReason')}:</strong> {selectedSkippedAppointment.skippedReason || t('tooFarFromHospital')}</p>
                </div>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                <p className="text-yellow-800 text-sm">
                  ⚠️ <strong>{t('note')}:</strong> {t('thisWillCreate')}
                </p>
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => {
                    setShowReallocateModal(false);
                    setSelectedSkippedAppointment(null);
                  }}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
                >
                  {t('cancel')}
                </button>
                <button
                  onClick={handleReallocateToken}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-medium"
                >
                  {t('confirmReallocation')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manual Token Creation Modal */}
      {showManualTokenModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto m-4">
            <div className="bg-red-600 text-white px-6 py-4 rounded-t-xl flex justify-between items-center">
              <h3 className="text-lg font-semibold">{t('createManualToken')}</h3>
              <button
                onClick={() => {
                  setShowManualTokenModal(false);
                  setManualTokenForm({
                    patientName: '',
                    patientPhone: '',
                    patientEmail: '',
                    doctorId: '',
                    appointmentTime: '',
                    appointmentDate: '',
                    reason: 'manual_entry',
                    priority: 'normal'
                  });
                }}
                className="text-white hover:text-gray-200 text-2xl font-bold"
              >
                ×
              </button>
            </div>
            
            <form onSubmit={handleManualTokenSubmit} className="p-6">
              <div className="grid md:grid-cols-2 gap-4">
                {/* Patient Information */}
                <div className="md:col-span-2">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 border-b pb-2">{t('patientInformation')}</h4>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('patientName')} *
                  </label>
                  <input
                    type="text"
                    required
                    value={manualTokenForm.patientName}
                    onChange={(e) => setManualTokenForm(prev => ({...prev, patientName: e.target.value}))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                    placeholder={t('enterPatientFullName')}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('phoneNumber')} *
                  </label>
                  <input
                    type="tel"
                    required
                    value={manualTokenForm.patientPhone}
                    onChange={(e) => setManualTokenForm(prev => ({...prev, patientPhone: e.target.value}))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                    placeholder={t('phoneNumberPlaceholder')}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('emailAddress')}
                  </label>
                  <input
                    type="email"
                    value={manualTokenForm.patientEmail}
                    onChange={(e) => setManualTokenForm(prev => ({...prev, patientEmail: e.target.value}))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                    placeholder={t('emailPlaceholder')}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('priorityLevel')} *
                  </label>
                  <select
                    required
                    value={manualTokenForm.priority}
                    onChange={(e) => setManualTokenForm(prev => ({...prev, priority: e.target.value}))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    <option value="normal">{t('normal')}</option>
                    <option value="high">{t('highPriority')}</option>
                    <option value="emergency">{t('emergency')}</option>
                  </select>
                </div>
                
                {/* Appointment Details */}
                <div className="md:col-span-2 mt-6">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 border-b pb-2">{t('appointmentDetails')}</h4>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('selectDoctor')} *
                  </label>
                  <select
                    required
                    value={manualTokenForm.doctorId}
                    onChange={(e) => setManualTokenForm(prev => ({...prev, doctorId: e.target.value}))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    <option value="">{t('chooseADoctor')}</option>
                    {doctors.map(doctor => (
                      <option key={doctor._id} value={doctor._id}>
                        {doctor.name} - {doctor.specialty}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('appointmentDate')} *
                  </label>
                  <input
                    type="date"
                    required
                    value={manualTokenForm.appointmentDate}
                    onChange={(e) => setManualTokenForm(prev => ({...prev, appointmentDate: e.target.value}))}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('appointmentTime')} *
                    <span className="text-xs text-gray-500 ml-1">({t('systemTimeValidated')})</span>
                  </label>
                  <input
                    type="time"
                    required
                    value={manualTokenForm.appointmentTime}
                    onChange={(e) => setManualTokenForm(prev => ({...prev, appointmentTime: e.target.value}))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {t('currentTime')}: <CurrentTime showSeconds={false} className="text-gray-600" />
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('visitReason')}
                  </label>
                  <input
                    type="text"
                    value={manualTokenForm.reason}
                    onChange={(e) => setManualTokenForm(prev => ({...prev, reason: e.target.value}))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                    placeholder={t('reasonForVisitOptional')}
                  />
                </div>
              </div>
              
              {/* Information Note */}
              <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <svg className="w-6 h-6 text-blue-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <h5 className="text-blue-900 font-medium mb-1">{t('manualTokenCreation')}</h5>
                    <p className="text-blue-800 text-sm">
                      {t('manualTokenCreationDescription')}
                    </p>
                  </div>
                </div>
              </div>
              
              {/* Action Buttons */}
              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowManualTokenModal(false);
                    setManualTokenForm({
                      patientName: '',
                      patientPhone: '',
                      patientEmail: '',
                      doctorId: '',
                      appointmentTime: '',
                      appointmentDate: '',
                      reason: 'manual_entry',
                      priority: 'normal'
                    });
                  }}
                  className="flex-1 px-4 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-medium"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingManualToken}
                  className="flex-1 px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmittingManualToken ? (
                    <>
                      <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25"></circle>
                        <path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" className="opacity-75"></path>
                      </svg>
                      {t('creatingToken')}
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                      {t('createToken')}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* AI Chatbot */}
      <Chatbot />
    </div>
  );
}

export default AdminDashboard;
