import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useLanguage } from '../context/LanguageContext';
import { useTranslation } from '../utils/translations';

/**
 * AdminStatisticsOverview Component
 * Displays real-time statistics and charts for admin dashboard
 */
const AdminStatisticsOverview = () => {
  const { language } = useLanguage();
  const { t } = useTranslation(language);
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Helper function to translate medical specializations
  const translateSpecialization = (specialization) => {
    if (!specialization) return '';
    
    // For Tamil, translate specializations
    if (language === 'ta') {
      const spec = specialization.toLowerCase().trim();
      const specializationMap = {
        'general medicine': 'பொது மருத்துவம்',
        'cardiologist': 'இதய மருத்துவர்',
        'cardiology': 'இதயவியல்',
        'ent': 'காது, மூக்கு, தொண்டை',
        'orthopedic': 'எலும்பு மருத்துவம்',
        'pediatrics': 'குழந்தை மருத்துவம்',
        'gynecology': 'பெண்கள் மருத்துவம்',
        'dermatology': 'தோல் மருத்துவம்',
        'neurology': 'நரம்பு மருத்துவம்',
        'psychiatry': 'மனநல மருத்துவம்'
      };
      return specializationMap[spec] || specialization;
    }
    
    // For other languages, use translation keys
    const spec = specialization.toLowerCase().trim();
    const specializationMap = {
      'general medicine': t('generalMedicine'),
      'cardiologist': t('cardiologist'),
      'cardiology': t('cardiology'),
      'ent': t('ent'),
      'orthopedic': t('orthopedic'),
      'pediatrics': t('pediatrics'),
      'gynecology': t('gynecology'),
      'dermatology': t('dermatology'),
      'neurology': t('neurology'),
      'psychiatry': t('psychiatry')
    };
    return specializationMap[spec] || specialization;
  };

  // Helper function to transliterate names to Tamil script
  const transliterateName = (name) => {
    if (!name || language !== 'ta') return name; // Only transliterate for Tamil
    
    const transliterationMap = {
      // Common Indian names
      'sudhan': 'சுதன்', 'kumar': 'குமார்', 'harish': 'ஹரிஷ்', 'harsh': 'ஹர்ஷ்',
      'harisharan': 'ஹரிஷரன்', 'vishnu': 'விஷ்ணு', 'vishu': 'விஷு',
      'loganathan': 'லோகநாதன்', 'prasanth': 'பிரசாந்த்', 'priya': 'பிரியா',
      'raj': 'ராஜ்', 'singh': 'சிங்', 'sharma': 'ஷர்மா', 'patel': 'படேல்',
      'reddy': 'ரெட்டி', 'krishna': 'கிருஷ்ணா', 'ravi': 'ரவி', 'vijay': 'விஜய்',
      'arun': 'அருண்', 'anand': 'ஆனந்த்', 'deepak': 'தீபக்', 'ganesh': 'கணேஷ்',
      'lakshmi': 'லட்சுமி', 'murali': 'முரளி', 'nithya': 'நித்யா', 'pooja': 'பூஜா',
      'ramesh': 'ரமேஷ்', 'sanjay': 'சஞ்சய்', 'suresh': 'சுரேஷ்', 'venkat': 'வெங்கட்',
      'karthik': 'கார்த்திக்', 'manoj': 'மனோஜ்', 'naveen': 'நவீன்', 'praveen': 'பிரவீன்',
      'siva': 'சிவா', 'selva': 'செல்வா', 'tamil': 'தமிழ்', 'vimal': 'விமல்'
    };

    // Try to match full name first, then word by word
    const lowerName = name.toLowerCase().trim();
    if (transliterationMap[lowerName]) {
      return transliterationMap[lowerName];
    }

    // Split name and transliterate each part
    return name.split(' ').map(part => {
      const lowerPart = part.toLowerCase().trim();
      return transliterationMap[lowerPart] || part;
    }).join(' ');
  };

  // Fetch statistics from API
  const fetchStatistics = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/admin/statistics', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setStatistics(response.data.statistics);
      setError(null);
    } catch (err) {
      console.error('Error fetching statistics:', err);
      setError(err.response?.data?.message || 'Failed to fetch statistics');
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch and auto-refresh
  useEffect(() => {
    fetchStatistics();

    // Auto-refresh every 30 seconds
    let interval;
    if (autoRefresh) {
      interval = setInterval(fetchStatistics, 30000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoRefresh]);

  if (loading && !statistics) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error && !statistics) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-800">❌ {error}</p>
        <button 
          onClick={fetchStatistics}
          className="mt-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!statistics) return null;

  const { overview, today, charts, recentActivity } = statistics;

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">📊 {t('adminDashboard')}</h1>
          <p className="text-gray-600 mt-1">{t('realTimeSystemStats')}</p>
        </div>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded"
            />
            {t('autoRefresh')}
          </label>
          <button
            onClick={fetchStatistics}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            🔄 {t('refresh')}
          </button>
        </div>
      </div>

      {/* Overview Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon="🗓️"
          label={t('todaysAppointments')}
          value={overview.todayAppointments}
          color="green"
        />
        <StatCard
          icon="👥"
          label={t('totalPatients')}
          value={overview.totalPatients.toLocaleString()}
          color="purple"
        />
        <StatCard
          icon="👨‍⚕️"
          label={t('totalDoctors')}
          value={overview.totalDoctors}
          color="indigo"
        />
        <StatCard
          icon="🩺"
          label={t('activeDoctorsToday')}
          value={overview.activeDoctors}
          color="teal"
        />
      </div>

      {/* Today's Performance */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">📈 {t('todaysPerformance')}</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <MetricBox label={t('total')} value={today.total} color="gray" />
          <MetricBox label={t('scheduled')} value={today.scheduled} color="blue" />
          <MetricBox label={t('inProgress')} value={today.inProgress} color="yellow" />
          <MetricBox label={t('completed')} value={today.completed} color="green" />
          <MetricBox label={t('cancelled')} value={today.cancelled} color="red" />
          <MetricBox label={t('completionRate')} value={today.completionRate} color="purple" />
        </div>
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <span className="text-gray-600">⏱️ {t('averageWaitTime')}:</span>
            <span className="text-2xl font-bold text-blue-600">{today.averageWaitTime}</span>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Distribution */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">📊 {t('statusDistribution')}</h3>
          <div className="space-y-3">
            {Object.entries(charts.appointmentsByStatus).map(([status, count]) => (
              <StatusBar
                key={status}
                label={t(status) || status.charAt(0).toUpperCase() + status.slice(1)}
                value={count}
                max={today.total}
                color={getStatusColor(status)}
              />
            ))}
          </div>
        </div>

        {/* Peak Hours */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">⏰ {t('appointmentsByHour')}</h3>
          {charts.peakHour ? (
            <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded">
              <p className="text-sm text-yellow-800">
                🔥 <strong>{t('peakHour')}:</strong> {charts.peakHour.hour} ({charts.peakHour.count} {t('appointments')})
              </p>
            </div>
          ) : null}
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {charts.appointmentsByHour.map((item) => (
              <div key={item.hour} className="flex items-center gap-3">
                <span className="text-sm font-medium text-gray-600 w-16">{item.hour}</span>
                <div className="flex-1 bg-gray-200 rounded-full h-6">
                  <div
                    className="bg-blue-500 h-6 rounded-full flex items-center justify-end pr-2"
                    style={{ width: `${(item.count / 10) * 100}%` }}
                  >
                    <span className="text-xs text-white font-bold">{item.count}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4">🕐 {t('recentActivity')}</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('token')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('patient')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('doctor')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('specialization')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('status')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('date')}</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {recentActivity.map((activity) => (
                <tr key={activity.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                    {activity.tokenNumber}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                    {transliterateName(activity.patient)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                    {transliterateName(activity.doctor)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                    {translateSpecialization(activity.specialization)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusBadge status={activity.status} t={t} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                    {new Date(activity.date).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Last Updated */}
      <div className="text-center text-sm text-gray-500">
        {t('lastUpdated')}: {new Date(statistics.timestamp).toLocaleString()}
      </div>
    </div>
  );
};

// Reusable Components

const StatCard = ({ icon, label, value, color }) => {
  const colors = {
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    purple: 'bg-purple-500',
    indigo: 'bg-indigo-500',
    teal: 'bg-teal-500',
    red: 'bg-red-500',
    yellow: 'bg-yellow-500'
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <span className="text-3xl">{icon}</span>
        <div className={`w-12 h-12 ${colors[color]} rounded-full opacity-10`}></div>
      </div>
      <p className="text-sm text-gray-600 mb-1">{label}</p>
      <p className="text-3xl font-bold text-gray-800">{value}</p>
    </div>
  );
};

const MetricBox = ({ label, value, color }) => {
  const colors = {
    gray: 'text-gray-600',
    blue: 'text-blue-600',
    yellow: 'text-yellow-600',
    green: 'text-green-600',
    red: 'text-red-600',
    purple: 'text-purple-600'
  };

  return (
    <div className="text-center">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${colors[color]}`}>{value}</p>
    </div>
  );
};

const StatusBar = ({ label, value, max, color }) => {
  const percentage = max > 0 ? (value / max) * 100 : 0;
  
  const colors = {
    blue: 'bg-blue-500',
    yellow: 'bg-yellow-500',
    green: 'bg-green-500',
    red: 'bg-red-500'
  };

  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-gray-600">{label}</span>
        <span className="font-semibold text-gray-800">{value}</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-4">
        <div
          className={`${colors[color]} h-4 rounded-full transition-all duration-300`}
          style={{ width: `${percentage}%` }}
        ></div>
      </div>
    </div>
  );
};

const StatusBadge = ({ status, t }) => {
  const styles = {
    scheduled: 'bg-blue-100 text-blue-800',
    'in-progress': 'bg-yellow-100 text-yellow-800',
    completed: 'bg-green-100 text-green-800',
    cancelled: 'bg-red-100 text-red-800',
    waiting: 'bg-purple-100 text-purple-800'
  };

  const getStatusText = (status) => {
    const statusMap = {
      'scheduled': t('scheduled'),
      'in-progress': t('inProgress'),
      'completed': t('completed'),
      'cancelled': t('cancelled'),
      'waiting': t('waiting')
    };
    return statusMap[status] || status;
  };

  return (
    <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
      {getStatusText(status).toUpperCase()}
    </span>
  );
};

const getStatusColor = (status) => {
  const colors = {
    scheduled: 'blue',
    inProgress: 'yellow',
    completed: 'green',
    cancelled: 'red'
  };
  return colors[status] || 'gray';
};

export default AdminStatisticsOverview;
