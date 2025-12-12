import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useLanguage } from '../context/LanguageContext';
import { useTranslation } from '../utils/translations';

const TokenManagement = () => {
  const { language } = useLanguage();
  const { t } = useTranslation(language);
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [activityLog, setActivityLog] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedToken, setSelectedToken] = useState(null);
  const [activeView, setActiveView] = useState('overview'); // overview, activity, statistics, search
  const [showManualTokenModal, setShowManualTokenModal] = useState(false);
  const [manualTokenForm, setManualTokenForm] = useState({
    patientName: '',
    patientPhone: '',
    patientAge: '',
    patientGender: 'male',
    doctorId: '',
    appointmentDate: new Date().toISOString().split('T')[0],
    timeSlot: '',
    description: '',
    isEmergency: false
  });
  const [doctors, setDoctors] = useState([]);

  const API_BASE = 'http://localhost:5000/api/admin/tokens';

  useEffect(() => {
    fetchOverview();
    fetchActivityLog();
    fetchStatistics();
    fetchDoctors();
    
    // Set up auto-refresh every 30 seconds
    const interval = setInterval(() => {
      if (activeView === 'activity') {
        fetchActivityLog();
      }
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const fetchOverview = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE}/overview`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log('Overview response:', response.data);
      // Backend returns { success, date, stats, appointments }
      setOverview(response.data.stats || {});
    } catch (error) {
      console.error('Error fetching overview:', error);
    }
  };

  const fetchActivityLog = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE}/activity-log`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log('Activity log response:', response.data);
      // Backend returns { success, date, count, activityLog }
      setActivityLog(response.data.activityLog || []);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching activity log:', error);
      setLoading(false);
    }
  };

  const fetchStatistics = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE}/statistics`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log('Statistics response:', response.data);
      // Backend returns { success, dateRange, summary, doctorPerformance, ... }
      setStatistics(response.data.summary || {});
    } catch (error) {
      console.error('Error fetching statistics:', error);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      alert('Please enter a search term');
      return;
    }
    
    try {
      const token = localStorage.getItem('token');
      const query = searchQuery.trim();
      
      console.log('🔍 Starting search for:', query);
      
      // Build search params - search across multiple fields
      const params = new URLSearchParams();
      
      // Check if it's a token number (starts with T or is numeric)
      if (query.match(/^T?\d+$/i)) {
        const tokenNum = query.replace(/^T/i, '');
        params.append('tokenNumber', tokenNum);
        console.log('Searching by token number:', tokenNum);
      }
      
      // Check if it's a phone number (contains only digits and is 10+ digits)
      if (query.match(/^\d{10,}$/)) {
        params.append('phone', query);
        console.log('Searching by phone:', query);
      }
      
      // Always search by name as well
      params.append('patientName', query);
      console.log('Searching by patient name:', query);
      
      const searchUrl = `${API_BASE}/search?${params.toString()}`;
      console.log('Search URL:', searchUrl);
      
      const response = await axios.get(searchUrl, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      console.log('✅ Search response:', response.data);
      console.log('Results count:', response.data.count);
      console.log('Results:', response.data.results);
      
      // Backend returns { success, count, results }
      setSearchResults(response.data.results || []);
      
      if (response.data.results.length === 0) {
        console.log('⚠️ No results found for:', query);
      } else {
        console.log('✅ Found', response.data.results.length, 'results');
      }
    } catch (error) {
      console.error('❌ Error searching tokens:', error);
      console.error('Error details:', error.response?.data);
      alert('Error searching tokens: ' + (error.response?.data?.message || error.message));
    }
  };

  const fetchTokenDetails = async (tokenId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE}/${tokenId}/details`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log('Token details response:', response.data);
      // Backend returns { success, token }
      setSelectedToken(response.data.token || {});
    } catch (error) {
      console.error('Error fetching token details:', error);
    }
  };

  const updateTokenStatus = async (tokenId, newStatus, reason) => {
    try {
      const token = localStorage.getItem('token');
      await axios.patch(`${API_BASE}/${tokenId}/status`, 
        { status: newStatus, reason },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('Token status updated successfully');
      fetchActivityLog();
      fetchOverview();
      setSelectedToken(null);
    } catch (error) {
      console.error('Error updating token status:', error);
      alert('Failed to update token status');
    }
  };

  const fetchDoctors = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/doctor/auth', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDoctors(response.data || []);
    } catch (error) {
      console.error('Error fetching doctors:', error);
    }
  };

  const handleManualTokenCreate = async () => {
    try {
      if (!manualTokenForm.patientName || !manualTokenForm.patientPhone || !manualTokenForm.doctorId || !manualTokenForm.timeSlot) {
        alert(t('pleaseSelectTokenAndReason'));
        return;
      }

      const token = localStorage.getItem('token');
      const response = await axios.post(
        'http://localhost:5000/api/appointments/manual-create',
        manualTokenForm,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        alert(t('tokenCreatedSuccessfully'));
        setShowManualTokenModal(false);
        setManualTokenForm({
          patientName: '',
          patientPhone: '',
          patientAge: '',
          patientGender: 'male',
          doctorId: '',
          appointmentDate: new Date().toISOString().split('T')[0],
          timeSlot: '',
          description: ''
        });
        fetchOverview();
        fetchActivityLog();
      }
    } catch (error) {
      console.error('Error creating token:', error);
      alert(error.response?.data?.message || t('failedToCreateToken'));
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      'pending': 'bg-yellow-100 text-yellow-800',
      'confirmed': 'bg-blue-100 text-blue-800',
      'completed': 'bg-green-100 text-green-800',
      'cancelled': 'bg-red-100 text-red-800',
      'skipped': 'bg-gray-100 text-gray-800',
      'no-show': 'bg-orange-100 text-orange-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">{t('tokenManagement')}</h2>
        <div className="flex gap-2">
          <button
            onClick={() => setShowManualTokenModal(true)}
            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            {t('manualAddToken')}
          </button>
          <button 
            onClick={() => { fetchActivityLog(); fetchOverview(); fetchStatistics(); }}
            className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {t('refresh')}
          </button>
        </div>
      </div>

      {/* Overview Cards */}
      {overview && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-blue-500">
            <p className="text-gray-600 text-sm">{t('totalTokens')}</p>
            <p className="text-2xl font-bold text-gray-800">{overview.totalTokens || 0}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-green-500">
            <p className="text-gray-600 text-sm">{t('completed')}</p>
            <p className="text-2xl font-bold text-gray-800">{overview.completed || 0}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-yellow-500">
            <p className="text-gray-600 text-sm">{t('pending')}</p>
            <p className="text-2xl font-bold text-gray-800">{overview.pending || 0}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-red-500">
            <p className="text-gray-600 text-sm">{t('cancelledSkipped')}</p>
            <p className="text-2xl font-bold text-gray-800">{(overview.cancelled || 0) + (overview.skipped || 0)}</p>
          </div>
        </div>
      )}

      {/* View Tabs */}
      <div className="bg-white rounded-lg shadow-md">
        <div className="border-b">
          <div className="flex overflow-x-auto">
            {['overview', 'activity', 'statistics', 'search'].map(view => (
              <button
                key={view}
                onClick={() => setActiveView(view)}
                className={`px-6 py-3 font-medium capitalize whitespace-nowrap ${
                  activeView === view
                    ? 'border-b-2 border-red-600 text-red-600'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                {t(view)}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6">
          {/* Overview View */}
          {activeView === 'overview' && overview && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800">{t('todaysSummary')}</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600">{t('confirmed')}</p>
                  <p className="text-xl font-bold text-blue-600">{overview.confirmed || 0}</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600">{t('noShow')}</p>
                  <p className="text-xl font-bold text-orange-600">{overview.noShow || 0}</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600">{t('skipped')}</p>
                  <p className="text-xl font-bold text-gray-600">{overview.skipped || 0}</p>
                </div>
              </div>
              <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-800 font-medium">💡 {t('quickTip')}</p>
                <p className="text-sm text-blue-700 mt-1">
                  {t('tokensAutoSkippedMessage')}
                </p>
              </div>
            </div>
          )}

          {/* Activity Log View */}
          {activeView === 'activity' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800">{t('recentActivity')}</h3>
              {activityLog.length === 0 ? (
                <p className="text-gray-600 text-center py-8">{t('noRecentActivity')}</p>
              ) : (
                <div className="space-y-3">
                  {activityLog.map((activity, index) => (
                    <div key={index} className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer transition"
                         onClick={() => fetchTokenDetails(activity.id)}>
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-gray-800">Token #{activity.tokenNumber}</span>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(activity.status)}`}>
                              {activity.status}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 mt-1">
                            Patient: {activity.patientName} | Doctor: {activity.doctorName}
                          </p>
                          <p className="text-sm text-gray-500 mt-1">
                            {activity.timeSlot} | {formatDate(activity.lastUpdate)}
                          </p>
                        </div>
                        {activity.events?.locationCheckResult && (
                          <div className="ml-4">
                            <span className={`px-2 py-1 rounded text-xs ${
                              activity.events.locationCheckResult === 'within_range' ? 'bg-green-100 text-green-800' :
                              activity.events.locationCheckResult === 'too_far' ? 'bg-red-100 text-red-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {activity.events.locationCheckResult === 'within_range' ? '✓ In Range' :
                               activity.events.locationCheckResult === 'too_far' ? '✗ Too Far' :
                               activity.events.locationCheckResult}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Statistics View */}
          {activeView === 'statistics' && statistics && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800">{t('tokenStatistics')}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium text-gray-700 mb-3">{t('averageWaitTime')}</h4>
                  <p className="text-3xl font-bold text-blue-600">{statistics.averageWaitTime || 0} {t('min')}</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium text-gray-700 mb-3">{t('completionRate')}</h4>
                  <p className="text-3xl font-bold text-green-600">
                    {statistics.completionRate ? `${statistics.completionRate.toFixed(1)}%` : '0%'}
                  </p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium text-gray-700 mb-3">{t('noShowRate')}</h4>
                  <p className="text-3xl font-bold text-orange-600">
                    {statistics.noShowRate ? `${statistics.noShowRate.toFixed(1)}%` : '0%'}
                  </p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium text-gray-700 mb-3">{t('autoSkipRate')}</h4>
                  <p className="text-3xl font-bold text-red-600">
                    {statistics.autoSkipRate ? `${statistics.autoSkipRate.toFixed(1)}%` : '0%'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Search View */}
          {activeView === 'search' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800">Search Tokens</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  placeholder="Search by token number, patient name, or phone..."
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                />
                <button 
                  onClick={handleSearch}
                  className="px-6 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
                >
                  Search
                </button>
              </div>
              
              {/* Search Results */}
              <div className="mt-4">
                {searchResults.length > 0 ? (
                  <div className="space-y-3">
                    <p className="text-sm text-gray-600 font-medium">Found {searchResults.length} result(s)</p>
                    {searchResults.map((result) => (
                      <div key={result.id} className="p-4 bg-white border border-gray-200 rounded-lg hover:shadow-md cursor-pointer transition"
                           onClick={() => fetchTokenDetails(result.id)}>
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <span className="text-lg font-bold text-gray-800">Token #{result.tokenNumber}</span>
                              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(result.status)}`}>
                                {result.status}
                              </span>
                            </div>
                            <p className="text-sm text-gray-800 font-medium mb-1">
                              👤 {result.patientName}
                            </p>
                            <p className="text-sm text-gray-600 mb-1">
                              📞 {result.patientPhone}
                            </p>
                            <p className="text-sm text-gray-600">
                              👨‍⚕️ Dr. {result.doctorName} ({result.specialization}) | 🕐 {result.timeSlot}
                            </p>
                            <p className="text-xs text-gray-500 mt-2">
                              📅 {new Date(result.date).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="text-right">
                            <button className="text-red-600 hover:text-red-700 text-sm font-medium">
                              View Details →
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : searchQuery ? (
                  <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                    <svg className="mx-auto h-12 w-12 text-gray-400 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <p className="text-gray-600 font-medium mb-1">No results found for "{searchQuery}"</p>
                    <p className="text-sm text-gray-500">Try searching by:</p>
                    <ul className="text-sm text-gray-500 mt-2 space-y-1">
                      <li>• Token number (e.g., T001 or 001)</li>
                      <li>• Patient name</li>
                      <li>• Phone number</li>
                    </ul>
                  </div>
                ) : (
                  <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                    <svg className="mx-auto h-12 w-12 text-gray-400 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <p className="text-gray-600 font-medium">Enter search criteria above</p>
                    <p className="text-sm text-gray-500 mt-1">Search by token number, patient name, or phone number</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Token Details Modal */}
      {selectedToken && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xl font-bold text-gray-800">Token #{selectedToken.tokenNumber} Details</h3>
                <button onClick={() => setSelectedToken(null)} className="text-gray-500 hover:text-gray-700">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Status</p>
                    <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium mt-1 ${getStatusColor(selectedToken.status)}`}>
                      {selectedToken.status}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Time Slot</p>
                    <p className="text-sm font-medium text-gray-800 mt-1">{selectedToken.timeSlot}</p>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h4 className="font-semibold text-gray-800 mb-2">Patient Information</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-sm text-gray-600">Name</p>
                      <p className="text-sm font-medium text-gray-800">{selectedToken.patient?.name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Phone</p>
                      <p className="text-sm font-medium text-gray-800">{selectedToken.patient?.phone}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Age</p>
                      <p className="text-sm font-medium text-gray-800">{selectedToken.patient?.age}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Gender</p>
                      <p className="text-sm font-medium text-gray-800">{selectedToken.patient?.gender}</p>
                    </div>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h4 className="font-semibold text-gray-800 mb-2">Doctor Information</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-sm text-gray-600">Name</p>
                      <p className="text-sm font-medium text-gray-800">Dr. {selectedToken.doctor?.name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Specialization</p>
                      <p className="text-sm font-medium text-gray-800">{selectedToken.doctor?.specialization}</p>
                    </div>
                  </div>
                </div>

                {selectedToken.timeline?.locationChecked && (
                  <div className="border-t pt-4">
                    <h4 className="font-semibold text-gray-800 mb-2">Location Check</h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-sm text-gray-600">Result</p>
                        <span className={`inline-block px-2 py-1 rounded text-xs mt-1 ${
                          selectedToken.timeline?.locationCheckResult === 'within_range' ? 'bg-green-100 text-green-800' :
                          selectedToken.timeline?.locationCheckResult === 'too_far' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {selectedToken.timeline?.locationCheckResult}
                        </span>
                      </div>
                      {selectedToken.timeline?.locationCheckDistance && (
                        <div>
                          <p className="text-sm text-gray-600">Distance</p>
                          <p className="text-sm font-medium text-gray-800">{selectedToken.timeline?.locationCheckDistance.toFixed(0)}m</p>
                        </div>
                      )}
                      <div className="col-span-2">
                        <p className="text-sm text-gray-600">Checked At</p>
                        <p className="text-sm font-medium text-gray-800">{formatDate(selectedToken.timeline?.locationChecked)}</p>
                      </div>
                    </div>
                  </div>
                )}

                {(selectedToken.status === 'scheduled' || selectedToken.status === 'waiting') && (
                  <div className="border-t pt-4">
                    <h4 className="font-semibold text-gray-800 mb-3">Admin Actions</h4>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => updateTokenStatus(selectedToken.id, 'completed', 'Admin confirmed completion')}
                        className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                      >
                        Mark Complete
                      </button>
                      <button 
                        onClick={() => {
                          const reason = prompt('Enter cancellation reason:');
                          if (reason) updateTokenStatus(selectedToken.id, 'cancelled', reason);
                        }}
                        className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manual Add Token Modal */}
      {showManualTokenModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="bg-green-600 text-white px-6 py-4 flex justify-between items-center rounded-t-lg sticky top-0">
              <h4 className="text-lg font-bold">{t('manualAddToken')}</h4>
              <button
                onClick={() => {
                  setShowManualTokenModal(false);
                  setManualTokenForm({
                    patientName: '',
                    patientPhone: '',
                    patientAge: '',
                    patientGender: 'male',
                    doctorId: '',
                    appointmentDate: new Date().toISOString().split('T')[0],
                    timeSlot: '',
                    description: ''
                  });
                }}
                className="text-white hover:text-gray-200 text-2xl font-bold"
              >
                ×
              </button>
            </div>
            <div className="p-6">
              <p className="text-gray-600 mb-4">
                {t('createManualTokenDescription')}
              </p>
              
              <div className="space-y-4">
                {/* Patient Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('patientName')} *
                  </label>
                  <input
                    type="text"
                    value={manualTokenForm.patientName}
                    onChange={(e) => setManualTokenForm(prev => ({ ...prev, patientName: e.target.value }))}
                    placeholder={t('enterPatientName')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>

                {/* Patient Phone */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('patientPhone')} *
                  </label>
                  <input
                    type="tel"
                    value={manualTokenForm.patientPhone}
                    onChange={(e) => setManualTokenForm(prev => ({ ...prev, patientPhone: e.target.value }))}
                    placeholder={t('enterPatientPhone')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>

                {/* Age and Gender */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t('age')}
                    </label>
                    <input
                      type="number"
                      value={manualTokenForm.patientAge}
                      onChange={(e) => setManualTokenForm(prev => ({ ...prev, patientAge: e.target.value }))}
                      placeholder={t('enterAge')}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t('gender')}
                    </label>
                    <select
                      value={manualTokenForm.patientGender}
                      onChange={(e) => setManualTokenForm(prev => ({ ...prev, patientGender: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                    >
                      <option value="male">{t('male')}</option>
                      <option value="female">{t('female')}</option>
                      <option value="other">{t('other')}</option>
                    </select>
                  </div>
                </div>

                {/* Emergency Checkbox */}
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="isEmergency"
                    checked={manualTokenForm.isEmergency}
                    onChange={(e) => setManualTokenForm({ ...manualTokenForm, isEmergency: e.target.checked })}
                    className="h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
                  />
                  <label htmlFor="isEmergency" className="ml-2 block text-sm font-medium text-gray-700">
                    {t('emergency')} <span className="text-red-500">({t('highPriority')})</span>
                  </label>
                </div>

                {/* Doctor Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('selectDoctor')} *
                  </label>
                  <select
                    value={manualTokenForm.doctorId}
                    onChange={(e) => setManualTokenForm(prev => ({ ...prev, doctorId: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    <option value="">-- {t('selectDoctor')} --</option>
                    {doctors.map(doctor => (
                      <option key={doctor._id} value={doctor._id}>
                        {doctor.name} - {doctor.specialization}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Date and Time */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t('appointmentDate')} *
                    </label>
                    <input
                      type="date"
                      value={manualTokenForm.appointmentDate}
                      onChange={(e) => setManualTokenForm(prev => ({ ...prev, appointmentDate: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t('timeSlot')} *
                    </label>
                    <input
                      type="time"
                      value={manualTokenForm.timeSlot}
                      onChange={(e) => setManualTokenForm(prev => ({ ...prev, timeSlot: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('description')}
                  </label>
                  <textarea
                    value={manualTokenForm.description}
                    onChange={(e) => setManualTokenForm(prev => ({ ...prev, description: e.target.value }))}
                    placeholder={t('enterDescription')}
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => {
                    setShowManualTokenModal(false);
                    setManualTokenForm({
                      patientName: '',
                      patientPhone: '',
                      patientAge: '',
                      patientGender: 'male',
                      doctorId: '',
                      appointmentDate: new Date().toISOString().split('T')[0],
                      timeSlot: '',
                      description: ''
                    });
                  }}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
                >
                  {t('cancel')}
                </button>
                <button
                  onClick={handleManualTokenCreate}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-medium"
                >
                  {t('createToken')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TokenManagement;
