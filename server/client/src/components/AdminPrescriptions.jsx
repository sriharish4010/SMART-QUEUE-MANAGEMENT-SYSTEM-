import { useState, useEffect } from 'react';
import api from '../utils/api';
import { useLanguage } from '../context/LanguageContext';
import { useTranslation } from '../utils/translations';

function AdminPrescriptions() {
  const { language } = useLanguage();
  const { t } = useTranslation(language);
  const [prescriptions, setPrescriptions] = useState([]);
  const [filteredPrescriptions, setFilteredPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPrescription, setSelectedPrescription] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  // Filter states
  const [filters, setFilters] = useState({
    tokenNumber: '',
    date: '',
    specialist: ''
  });

  // Available specialists list
  const [specialists, setSpecialists] = useState([]);

  useEffect(() => {
    fetchPrescriptions();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [filters, prescriptions]);

  const fetchPrescriptions = async () => {
    try {
      setLoading(true);
      
      // Add cache-busting parameter
      const response = await api.get(`/prescriptions/admin/all?_t=${Date.now()}`);
      
      const prescriptionsData = response.data.prescriptions || response.data || [];
      setPrescriptions(prescriptionsData);
      
      // Extract unique specialists
      const uniqueSpecialists = [...new Set(
        prescriptionsData
          .map(p => p.doctor?.specialization)
          .filter(Boolean)
      )];
      setSpecialists(uniqueSpecialists);
      
    } catch (error) {
      console.error('Error fetching prescriptions:', error);
      // Clear prescriptions on error
      setPrescriptions([]);
      setSpecialists([]);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...prescriptions];

    // Filter by token number
    if (filters.tokenNumber.trim()) {
      filtered = filtered.filter(p => 
        p.appointment?.tokenNumber?.toString().includes(filters.tokenNumber.trim())
      );
    }

    // Filter by date
    if (filters.date) {
      filtered = filtered.filter(p => {
        const prescriptionDate = new Date(p.createdAt).toISOString().split('T')[0];
        return prescriptionDate === filters.date;
      });
    }

    // Filter by specialist
    if (filters.specialist) {
      filtered = filtered.filter(p => 
        p.doctor?.specialization === filters.specialist
      );
    }

    setFilteredPrescriptions(filtered);
  };

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const clearFilters = () => {
    setFilters({
      tokenNumber: '',
      date: '',
      specialist: ''
    });
  };

  const handleViewDetails = (prescription) => {
    setSelectedPrescription(prescription);
    setShowDetailModal(true);
  };

  const printPrescription = (prescription) => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Prescription - ${prescription.prescriptionNumber}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 40px;
            max-width: 800px;
            margin: 0 auto;
          }
          .header {
            text-align: center;
            border-bottom: 3px solid #2563eb;
            padding-bottom: 20px;
            margin-bottom: 30px;
          }
          .header h1 {
            color: #2563eb;
            margin: 0;
            font-size: 28px;
          }
          .header p {
            margin: 5px 0;
            color: #666;
          }
          .info-section {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            margin-bottom: 30px;
          }
          .info-box {
            border: 1px solid #ddd;
            padding: 15px;
            border-radius: 8px;
          }
          .info-box h3 {
            margin: 0 0 10px 0;
            font-size: 14px;
            color: #666;
            text-transform: uppercase;
          }
          .info-box p {
            margin: 5px 0;
          }
          .diagnosis {
            background-color: #fef3c7;
            padding: 15px;
            border-radius: 8px;
            margin-bottom: 20px;
            border-left: 4px solid #f59e0b;
          }
          .diagnosis h3 {
            margin: 0 0 10px 0;
            color: #f59e0b;
          }
          .medications {
            margin-bottom: 30px;
          }
          .medications h3 {
            color: #2563eb;
            border-bottom: 2px solid #2563eb;
            padding-bottom: 10px;
            margin-bottom: 20px;
          }
          .medication-item {
            border: 1px solid #ddd;
            padding: 15px;
            margin-bottom: 15px;
            border-radius: 8px;
            background-color: #f9fafb;
          }
          .medication-name {
            font-weight: bold;
            font-size: 16px;
            color: #1f2937;
            margin-bottom: 8px;
          }
          .medication-details {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 10px;
            margin-top: 10px;
          }
          .medication-details span {
            font-size: 14px;
            color: #666;
          }
          .medication-details strong {
            color: #1f2937;
          }
          .notes {
            background-color: #dbeafe;
            padding: 15px;
            border-radius: 8px;
            margin-bottom: 20px;
            border-left: 4px solid #2563eb;
          }
          .notes h3 {
            margin: 0 0 10px 0;
            color: #2563eb;
          }
          .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 2px solid #ddd;
            text-align: right;
          }
          .signature {
            margin-top: 50px;
            text-align: right;
          }
          .signature p {
            margin: 5px 0;
          }
          @media print {
            body {
              padding: 20px;
            }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>🏥 MEDICAL PRESCRIPTION</h1>
          <p>Prescription No: <strong>${prescription.prescriptionNumber}</strong></p>
          <p>Date: ${new Date(prescription.createdAt).toLocaleDateString()}</p>
          ${prescription.appointment?.tokenNumber ? `<p>Token No: <strong>#${prescription.appointment.tokenNumber}</strong></p>` : ''}
        </div>

        <div class="info-section">
          <div class="info-box">
            <h3>Patient Information</h3>
            <p><strong>Name:</strong> ${prescription.patient?.name || 'N/A'}</p>
            <p><strong>Age:</strong> ${prescription.patient?.age || 'N/A'} years</p>
            <p><strong>Gender:</strong> ${prescription.patient?.gender || 'N/A'}</p>
            <p><strong>Phone:</strong> ${prescription.patient?.phone || 'N/A'}</p>
          </div>
          
          <div class="info-box">
            <h3>Doctor Information</h3>
            <p><strong>Dr. ${prescription.doctor?.name || 'N/A'}</strong></p>
            <p>${prescription.doctor?.specialization || 'N/A'}</p>
            <p><strong>Contact:</strong> ${prescription.doctor?.contact?.phone || 'N/A'}</p>
          </div>
        </div>

        <div class="diagnosis">
          <h3>📋 Diagnosis</h3>
          <p><strong>${prescription.diagnosis}</strong></p>
        </div>

        <div class="medications">
          <h3>💊 Prescribed Medications</h3>
          ${prescription.medications.map((med, index) => `
            <div class="medication-item">
              <div class="medication-name">${index + 1}. ${med.name}</div>
              <div class="medication-details">
                <span><strong>Dosage:</strong> ${med.dosage}</span>
                <span><strong>Frequency:</strong> ${med.frequency}</span>
                <span><strong>Duration:</strong> ${med.duration}</span>
              </div>
              ${med.instructions ? `<p style="margin-top: 10px; font-style: italic; color: #666;">Instructions: ${med.instructions}</p>` : ''}
            </div>
          `).join('')}
        </div>

        ${prescription.additionalNotes ? `
          <div class="notes">
            <h3>📝 Additional Notes</h3>
            <p>${prescription.additionalNotes}</p>
          </div>
        ` : ''}

        ${prescription.followUpDate ? `
          <div style="background-color: #fef3c7; padding: 15px; border-radius: 8px; border-left: 4px solid #f59e0b;">
            <p><strong>📅 Follow-up Date:</strong> ${new Date(prescription.followUpDate).toLocaleDateString()}</p>
          </div>
        ` : ''}

        <div class="footer">
          <div class="signature">
            <p>_______________________</p>
            <p><strong>Dr. ${prescription.doctor?.name || 'N/A'}</strong></p>
            <p>${prescription.doctor?.specialization || 'N/A'}</p>
          </div>
        </div>

        <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; text-align: center; color: #999; font-size: 12px;">
          <p>This is a computer-generated prescription. Signature may be verified electronically.</p>
          <p>For any queries, please contact the hospital.</p>
        </div>
      </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const activeFiltersCount = Object.values(filters).filter(v => v.trim()).length;

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6 mb-8">
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">{t('loadingPrescriptions')}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="bg-white rounded-lg shadow-md p-6 mb-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-xl font-bold text-gray-800">{t('allPrescriptions')}</h3>
            <p className="text-gray-600 text-sm mt-1">
              {t('manageViewPrescriptions')}
              {activeFiltersCount > 0 && (
                <span className="ml-2 text-blue-600 font-medium">
                  ({activeFiltersCount} {t('filter')}{activeFiltersCount > 1 ? 's' : ''} {t('active')})
                </span>
              )}
            </p>
          </div>
          <button
            onClick={fetchPrescriptions}
            className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span>{t('refresh')}</span>
          </button>
        </div>

        {/* Filters Section */}
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-semibold text-gray-800 flex items-center space-x-2">
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
              <span>{t('filterPrescriptions')}</span>
            </h4>
            {activeFiltersCount > 0 && (
              <button
                onClick={clearFilters}
                className="text-sm text-red-600 hover:text-red-700 font-medium flex items-center space-x-1"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                <span>{t('clearFilters')}</span>
              </button>
            )}
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {/* Token Number Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                🎫 {t('tokenNumber')}
              </label>
              <input
                type="text"
                value={filters.tokenNumber}
                onChange={(e) => handleFilterChange('tokenNumber', e.target.value)}
                placeholder={t('enterTokenNumber')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* Date Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                📅 {t('prescriptionDate')}
              </label>
              <input
                type="date"
                value={filters.date}
                onChange={(e) => handleFilterChange('date', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* Specialist Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                👨‍⚕️ {t('specialist')}
              </label>
              <select
                value={filters.specialist}
                onChange={(e) => handleFilterChange('specialist', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">{t('allSpecialists')}</option>
                {specialists.map((specialist, index) => (
                  <option key={index} value={specialist}>
                    {specialist}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Results Summary */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-gray-600 text-sm">
            {t('showing')} <strong>{filteredPrescriptions.length}</strong> {t('of')} <strong>{prescriptions.length}</strong> {t('prescriptions')}
          </p>
          {activeFiltersCount > 0 && filteredPrescriptions.length === 0 && (
            <p className="text-orange-600 text-sm font-medium">
              ⚠️ {t('noPrescriptionsMatch')}
            </p>
          )}
        </div>

        {/* Prescriptions List */}
        {filteredPrescriptions.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">💊</div>
            <p className="text-gray-500 text-lg">
              {activeFiltersCount > 0 ? t('noPrescriptionsMatchFilters') : t('noPrescriptionsFound')}
            </p>
            <p className="text-gray-400 text-sm mt-2">
              {activeFiltersCount > 0 ? t('tryAdjustingFilters') : t('prescriptionsWillAppear')}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredPrescriptions.map((prescription) => (
              <div
                key={prescription._id}
                className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    {/* Prescription Header */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        <div className="bg-blue-100 p-3 rounded-lg">
                          <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                        </div>
                        <div>
                          <h4 className="font-bold text-gray-800 text-lg">{prescription.prescriptionNumber}</h4>
                          <p className="text-gray-600 text-sm">
                            {prescription.appointment?.tokenNumber && (
                              <span className="mr-3">Token: #{prescription.appointment.tokenNumber}</span>
                            )}
                            <span>{new Date(prescription.createdAt).toLocaleDateString()}</span>
                          </p>
                        </div>
                      </div>
                      
                      <span className={`px-4 py-2 rounded-full text-sm font-medium ${
                        prescription.status === 'active' ? 'bg-green-100 text-green-800' :
                        prescription.status === 'completed' ? 'bg-blue-100 text-blue-800' :
                        prescription.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {prescription.status === 'active' ? '✓ Active' :
                         prescription.status === 'completed' ? '✓ Completed' :
                         prescription.status === 'cancelled' ? '✗ Cancelled' :
                         prescription.status}
                      </span>
                    </div>

                    {/* Details Grid */}
                    <div className="grid md:grid-cols-2 gap-4 mb-4">
                      <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                        <p className="text-gray-600 text-sm mb-1">👤 {t('patient')}</p>
                        <p className="font-semibold text-gray-800">{prescription.patient?.name || 'N/A'}</p>
                        <p className="text-gray-600 text-sm">
                          {prescription.patient?.age} {t('yrs')} • {prescription.patient?.gender}
                        </p>
                      </div>
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                        <p className="text-gray-600 text-sm mb-1">👨‍⚕️ {t('doctor')}</p>
                        <p className="font-semibold text-gray-800">Dr. {prescription.doctor?.name || 'N/A'}</p>
                        <p className="text-gray-600 text-sm">{prescription.doctor?.specialization || 'N/A'}</p>
                      </div>
                    </div>

                    {/* Diagnosis and Medications Preview */}
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
                      <p className="text-gray-700 text-sm">
                        <strong>🩺 {t('diagnosis')}:</strong> {prescription.diagnosis}
                      </p>
                      <p className="text-gray-700 text-sm mt-1">
                        <strong>💊 {t('medications')}:</strong> {prescription.medications.length} {prescription.medications.length > 1 ? t('items') : t('item')}
                        {prescription.medications.length > 0 && (
                          <span className="ml-2 text-gray-600">
                            ({prescription.medications.slice(0, 2).map(m => m.name).join(', ')}
                            {prescription.medications.length > 2 && `, +${prescription.medications.length - 2} ${t('more')}`})
                          </span>
                        )}
                      </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center space-x-3">
                      <button
                        onClick={() => handleViewDetails(prescription)}
                        className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium flex items-center justify-center space-x-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        <span>View Details</span>
                      </button>
                      <button
                        onClick={() => printPrescription(prescription)}
                        className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors text-sm font-medium flex items-center justify-center space-x-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                        </svg>
                        <span>Print</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {showDetailModal && selectedPrescription && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-6 z-50">
          <div className="bg-white rounded-lg p-8 max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-2xl font-bold text-gray-800">{selectedPrescription.prescriptionNumber}</h3>
                <p className="text-gray-600">
                  {selectedPrescription.appointment?.tokenNumber && `Token #${selectedPrescription.appointment.tokenNumber} • `}
                  Prescription Details
                </p>
              </div>
              <button
                onClick={() => setShowDetailModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Patient Info */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
              <h4 className="font-semibold text-green-800 mb-2">Patient Information</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-gray-800"><strong>Name:</strong> {selectedPrescription.patient?.name}</p>
                  <p className="text-gray-800"><strong>Age:</strong> {selectedPrescription.patient?.age} years</p>
                </div>
                <div>
                  <p className="text-gray-800"><strong>Gender:</strong> {selectedPrescription.patient?.gender}</p>
                  <p className="text-gray-800"><strong>Phone:</strong> {selectedPrescription.patient?.phone}</p>
                </div>
              </div>
            </div>

            {/* Doctor Info */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <h4 className="font-semibold text-blue-800 mb-2">Doctor Information</h4>
              <p className="text-gray-800"><strong>Name:</strong> Dr. {selectedPrescription.doctor?.name}</p>
              <p className="text-gray-800"><strong>Specialization:</strong> {selectedPrescription.doctor?.specialization}</p>
              {selectedPrescription.doctor?.contact?.phone && (
                <p className="text-gray-800"><strong>Contact:</strong> {selectedPrescription.doctor.contact.phone}</p>
              )}
            </div>

            {/* Diagnosis */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
              <h4 className="font-semibold text-yellow-800 mb-2">🩺 Diagnosis</h4>
              <p className="text-gray-800 font-medium">{selectedPrescription.diagnosis}</p>
            </div>

            {/* Medications */}
            <div className="mb-6">
              <h4 className="font-semibold text-gray-800 mb-3">💊 Prescribed Medications</h4>
              <div className="space-y-3">
                {selectedPrescription.medications.map((med, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                    <h5 className="font-bold text-gray-800 mb-2">{index + 1}. {med.name}</h5>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <p className="text-gray-700"><strong>Dosage:</strong> {med.dosage}</p>
                      <p className="text-gray-700"><strong>Frequency:</strong> {med.frequency}</p>
                      <p className="text-gray-700"><strong>Duration:</strong> {med.duration}</p>
                    </div>
                    {med.instructions && (
                      <p className="text-gray-700 mt-2 text-sm italic">
                        <strong>Instructions:</strong> {med.instructions}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Additional Notes */}
            {selectedPrescription.additionalNotes && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <h4 className="font-semibold text-blue-800 mb-2">📝 Additional Notes</h4>
                <p className="text-gray-800">{selectedPrescription.additionalNotes}</p>
              </div>
            )}

            {/* Follow-up Date */}
            {selectedPrescription.followUpDate && (
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-6">
                <h4 className="font-semibold text-orange-800 mb-2">📅 Follow-up Appointment</h4>
                <p className="text-gray-800">Scheduled for: <strong>{new Date(selectedPrescription.followUpDate).toLocaleDateString()}</strong></p>
              </div>
            )}

            {/* Meta Info */}
            <div className="text-sm text-gray-600 border-t pt-4">
              <p>Prescribed on: {new Date(selectedPrescription.createdAt).toLocaleString()}</p>
              <p>Status: <span className="font-semibold">{selectedPrescription.status}</span></p>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-3 mt-6">
              <button
                onClick={() => printPrescription(selectedPrescription)}
                className="flex-1 bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 font-semibold flex items-center justify-center space-x-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                <span>Print Prescription</span>
              </button>
              <button
                onClick={() => setShowDetailModal(false)}
                className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg hover:bg-gray-300 font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default AdminPrescriptions;
