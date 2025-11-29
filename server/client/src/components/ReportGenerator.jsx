import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useLanguage } from '../context/LanguageContext';
import { useTranslation } from '../utils/translations';

/**
 * ReportGenerator Component
 * Allows admin to generate and download PDF/Excel reports with filters
 */
const ReportGenerator = () => {
  const { language } = useLanguage();
  const { t } = useTranslation(language);
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    doctor: '',
    status: ''
  });

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState(null);

  // Fetch doctors list
  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get('http://localhost:5000/api/doctors', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setDoctors(response.data);
      } catch (err) {
        console.error('Error fetching doctors:', err);
      }
    };

    const fetchSummary = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get('http://localhost:5000/api/reports/summary', {
          headers: { Authorization: `Bearer ${token}` }
        });
        console.log('📊 Report summary response:', response.data);
        setSummary(response.data.summary || response.data);
      } catch (err) {
        console.error('Error fetching summary:', err);
        setError('Failed to load report summary');
      }
    };

    fetchDoctors();
    fetchSummary();
  }, []);

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };

  const resetFilters = () => {
    setFilters({
      startDate: '',
      endDate: '',
      doctor: '',
      status: ''
    });
  };

  const buildQueryString = () => {
    const params = new URLSearchParams();
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    if (filters.doctor) params.append('doctor', filters.doctor);
    if (filters.status) params.append('status', filters.status);
    return params.toString();
  };

  const downloadReport = async (format) => {
    try {
      setLoading(true);
      setError(null);

      const token = localStorage.getItem('token');
      const queryString = buildQueryString();
      const url = `http://localhost:5000/api/reports/appointments/${format}?${queryString}`;

      const response = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });

      // Create download link
      const blob = new Blob([response.data]);
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      
      // Set filename
      const timestamp = new Date().toISOString().split('T')[0];
      const extension = format === 'pdf' ? 'pdf' : 'xlsx';
      link.download = `appointments-report-${timestamp}.${extension}`;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);

      // Show success message
      alert(`✅ ${format.toUpperCase()} report downloaded successfully!`);
    } catch (err) {
      console.error('Error downloading report:', err);
      setError(err.response?.data?.message || `Failed to download ${format.toUpperCase()} report`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">📄 {t('reportGenerator')}</h1>
        <p className="text-gray-600">{t('generateDownloadReports')}</p>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <SummaryCard
            icon="📊"
            label={t('totalAppointments')}
            value={summary.totalAppointments}
            color="blue"
          />
          <SummaryCard
            icon="📅"
            label={t('today')}
            value={summary.todayAppointments}
            color="green"
          />
          <SummaryCard
            icon="📆"
            label={t('thisWeek')}
            value={summary.weekAppointments}
            color="purple"
          />
          <SummaryCard
            icon="🗓️"
            label={t('thisMonth')}
            value={summary.monthAppointments}
            color="indigo"
          />
        </div>
      )}

      {/* Filters Section */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">🔍 {t('filters')}</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Start Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t('startDate')}
            </label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t('endDate')}
            </label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Doctor Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t('doctor')}
            </label>
            <select
              value={filters.doctor}
              onChange={(e) => handleFilterChange('doctor', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">{t('allDoctors')}</option>
              {doctors.map((doctor) => (
                <option key={doctor._id} value={doctor._id}>
                  Dr. {doctor.name} ({doctor.specialization})
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t('status')}
            </label>
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">{t('allStatus')}</option>
              <option value="scheduled">{t('scheduled')}</option>
              <option value="in-progress">{t('inProgress')}</option>
              <option value="completed">{t('completed')}</option>
              <option value="cancelled">{t('cancelled')}</option>
              <option value="waiting">{t('waiting')}</option>
            </select>
          </div>
        </div>

        {/* Filter Actions */}
        <div className="mt-4 flex gap-3">
          <button
            onClick={resetFilters}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
          >
            🔄 {t('resetFilters')}
          </button>
          <div className="flex-1"></div>
          <span className="text-sm text-gray-500 self-center">
            {filters.startDate || filters.endDate || filters.doctor || filters.status
              ? `✓ ${t('filtersApplied')}`
              : t('noFiltersApplied')}
          </span>
        </div>
      </div>

      {/* Download Section */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">📥 {t('downloadReports')}</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* PDF Report */}
          <div className="border-2 border-red-200 rounded-lg p-6 hover:border-red-400 transition">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-4xl">📕</span>
              <div>
                <h3 className="text-lg font-bold text-gray-800">{t('pdfReport')}</h3>
                <p className="text-sm text-gray-600">{t('professionalPdfDocument')}</p>
              </div>
            </div>
            
            <ul className="text-sm text-gray-600 space-y-2 mb-4">
              <li>✓ {t('professionalHeader')}</li>
              <li>✓ {t('summaryStatistics')}</li>
              <li>✓ {t('colorCodedTable')}</li>
              <li>✓ {t('multiPageSupport')}</li>
              <li>✓ {t('printReadyFormat')}</li>
            </ul>

            <button
              onClick={() => downloadReport('pdf')}
              disabled={loading}
              className="w-full px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
            >
              {loading ? `⏳ ${t('generating')}` : `📄 ${t('downloadPdf')}`}
            </button>
          </div>

          {/* Excel Report */}
          <div className="border-2 border-green-200 rounded-lg p-6 hover:border-green-400 transition">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-4xl">📗</span>
              <div>
                <h3 className="text-lg font-bold text-gray-800">{t('excelReport')}</h3>
                <p className="text-sm text-gray-600">{t('detailedSpreadsheet')}</p>
              </div>
            </div>
            
            <ul className="text-sm text-gray-600 space-y-2 mb-4">
              <li>✓ {t('threeWorksheets')}</li>
              <li>✓ {t('colorCodedRows')}</li>
              <li>✓ {t('professionalFormatting')}</li>
              <li>✓ {t('easyToAnalyze')}</li>
              <li>✓ {t('editableDataFields')}</li>
            </ul>

            <button
              onClick={() => downloadReport('excel')}
              disabled={loading}
              className="w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
            >
              {loading ? `⏳ ${t('generating')}` : `📊 ${t('downloadExcel')}`}
            </button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-800">❌ {error}</p>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg shadow-lg p-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">⚡ {t('quickActions')}</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <QuickActionButton
            icon="📅"
            label={t('todaysReport')}
            description={t('downloadTodaysAppointments')}
            onClick={() => {
              const today = new Date().toISOString().split('T')[0];
              setFilters({
                startDate: today,
                endDate: today,
                doctor: '',
                status: ''
              });
              // Automatically trigger PDF download after setting filters
              setTimeout(() => downloadReport('pdf'), 100);
            }}
          />
          
          <QuickActionButton
            icon="📆"
            label={t('thisWeek')}
            description={t('downloadThisWeekData')}
            onClick={() => {
              const today = new Date();
              const weekStart = new Date(today.setDate(today.getDate() - today.getDay()));
              const weekEnd = new Date(today.setDate(today.getDate() - today.getDay() + 6));
              setFilters({
                startDate: weekStart.toISOString().split('T')[0],
                endDate: weekEnd.toISOString().split('T')[0],
                doctor: '',
                status: ''
              });
              // Automatically trigger PDF download after setting filters
              setTimeout(() => downloadReport('pdf'), 100);
            }}
          />
          
          <QuickActionButton
            icon="🗓️"
            label={t('thisMonth')}
            description={t('downloadMonthlyReport')}
            onClick={() => {
              const today = new Date();
              const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
              const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
              setFilters({
                startDate: monthStart.toISOString().split('T')[0],
                endDate: monthEnd.toISOString().split('T')[0],
                doctor: '',
                status: ''
              });
              // Automatically trigger PDF download after setting filters
              setTimeout(() => downloadReport('pdf'), 100);
            }}
          />
        </div>
      </div>

      {/* Info Section */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-semibold text-blue-900 mb-2">💡 {t('tips')}</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• {t('tipDateFilters')}</li>
          <li>• {t('tipFilterByDoctor')}</li>
          <li>• {t('tipFilterByStatus')}</li>
          <li>• {t('tipPdfReports')}</li>
          <li>• {t('tipExcelReports')}</li>
        </ul>
      </div>
    </div>
  );
};

// Reusable Components

const SummaryCard = ({ icon, label, value, color }) => {
  const colors = {
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    purple: 'bg-purple-500',
    indigo: 'bg-indigo-500'
  };

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <div className="flex items-center gap-3">
        <span className="text-3xl">{icon}</span>
        <div>
          <p className="text-sm text-gray-600">{label}</p>
          <p className={`text-2xl font-bold ${colors[color].replace('bg-', 'text-')}`}>
            {value?.toLocaleString() || 0}
          </p>
        </div>
      </div>
    </div>
  );
};

const QuickActionButton = ({ icon, label, description, onClick }) => {
  return (
    <button
      onClick={onClick}
      className="bg-white rounded-lg p-4 hover:shadow-lg transition text-left"
    >
      <div className="flex items-start gap-3">
        <span className="text-2xl">{icon}</span>
        <div>
          <h3 className="font-semibold text-gray-800">{label}</h3>
          <p className="text-sm text-gray-600">{description}</p>
        </div>
      </div>
    </button>
  );
};

export default ReportGenerator;
