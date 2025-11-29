import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useLanguage } from '../context/LanguageContext';
import { useTranslation } from '../utils/translations';

const EPrescription = () => {
  const { language } = useLanguage();
  const { t } = useTranslation(language);
  const [prescriptions, setPrescriptions] = useState([]);
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [selectedPrescription, setSelectedPrescription] = useState(null);
  
  const [formData, setFormData] = useState({
    patientId: '',
    appointmentId: '',
    diagnosis: '',
    medications: [{ name: '', dosage: '', frequency: '', duration: '', instructions: '' }],
    additionalNotes: '',
    followUpDate: '',
    // Vital Signs
    weight: '',
    temperature: '',
    bloodPressureSystolic: '',
    bloodPressureDiastolic: ''
  });

  useEffect(() => {
    fetchPrescriptions();
    fetchPatients();
    fetchAppointments();
  }, []);

  const fetchPrescriptions = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/prescriptions/doctor', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPrescriptions(response.data.prescriptions || []);
    } catch (error) {
      console.error('Error fetching prescriptions:', error);
    }
  };

  const fetchPatients = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/appointments/doctor-queue', {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Extract unique patients from appointments
      const uniquePatients = response.data
        .filter(apt => apt.patient)
        .map(apt => apt.patient)
        .filter((patient, index, self) => 
          index === self.findIndex(p => p._id === patient._id)
        );
      setPatients(uniquePatients);
    } catch (error) {
      console.error('Error fetching patients:', error);
    }
  };

  const fetchAppointments = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/appointments/doctor-queue', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAppointments(response.data || []);
    } catch (error) {
      console.error('Error fetching appointments:', error);
    }
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleMedicationChange = (index, field, value) => {
    const newMedications = [...formData.medications];
    newMedications[index][field] = value;
    setFormData({ ...formData, medications: newMedications });
  };

  const addMedication = () => {
    setFormData({
      ...formData,
      medications: [...formData.medications, { name: '', dosage: '', frequency: '', duration: '', instructions: '' }]
    });
  };

  const removeMedication = (index) => {
    const newMedications = formData.medications.filter((_, i) => i !== index);
    setFormData({ ...formData, medications: newMedications });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/prescriptions', formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      alert(
        '✅ Prescription created successfully!\n\n' +
        '📧 The prescription will be emailed to the patient when you:\n' +
        '1. Go to "Patient Queue" section above\n' +
        '2. Find this patient\'s appointment\n' +
        '3. Click the "Complete" button\n\n' +
        'This will automatically send the prescription to the patient\'s email.'
      );
      setShowForm(false);
      resetForm();
      fetchPrescriptions();
    } catch (error) {
      console.error('Error creating prescription:', error);
      alert('Failed to create prescription');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      patientId: '',
      appointmentId: '',
      diagnosis: '',
      medications: [{ name: '', dosage: '', frequency: '', duration: '', instructions: '' }],
      additionalNotes: '',
      followUpDate: '',
      weight: '',
      temperature: '',
      bloodPressureSystolic: '',
      bloodPressureDiastolic: ''
    });
  };

  const viewPrescription = (prescription) => {
    setSelectedPrescription(prescription);
  };

  const printPrescription = (prescription) => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Prescription - ${prescription.prescriptionNumber}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; }
            .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px; }
            .header h1 { margin: 0; color: #dc2626; }
            .section { margin-bottom: 25px; }
            .section-title { font-weight: bold; font-size: 18px; margin-bottom: 10px; color: #333; }
            .info-row { display: flex; margin-bottom: 8px; }
            .info-label { font-weight: bold; width: 150px; }
            .medications { border: 1px solid #ddd; padding: 15px; border-radius: 5px; }
            .medication { margin-bottom: 15px; padding: 10px; background: #f9f9f9; border-left: 3px solid #dc2626; }
            .footer { margin-top: 50px; text-align: center; font-size: 12px; color: #666; }
            @media print { body { padding: 20px; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>E-PRESCRIPTION</h1>
            <p>${prescription.prescriptionNumber}</p>
          </div>
          
          <div class="section">
            <div class="section-title">Doctor Information</div>
            <div class="info-row">
              <div class="info-label">Name:</div>
              <div>Dr. ${prescription.doctor?.name}</div>
            </div>
            <div class="info-row">
              <div class="info-label">Specialization:</div>
              <div>${prescription.doctor?.specialization}</div>
            </div>
          </div>
          
          <div class="section">
            <div class="section-title">Patient Information</div>
            <div class="info-row">
              <div class="info-label">Name:</div>
              <div>${prescription.patient?.name}</div>
            </div>
            <div class="info-row">
              <div class="info-label">Age:</div>
              <div>${prescription.patient?.age} years</div>
            </div>
            <div class="info-row">
              <div class="info-label">Gender:</div>
              <div>${prescription.patient?.gender}</div>
            </div>
            <div class="info-row">
              <div class="info-label">Date:</div>
              <div>${new Date(prescription.createdAt).toLocaleDateString()}</div>
            </div>
          </div>
          
          <div class="section">
            <div class="section-title">Diagnosis</div>
            <p>${prescription.diagnosis}</p>
            
            ${prescription.weight || prescription.temperature || prescription.bloodPressureSystolic || prescription.bloodPressureDiastolic ? `
            <div class="section-title">Vital Signs</div>
            <div class="vital-signs">
              ${prescription.weight ? `<p><strong>Weight:</strong> ${prescription.weight} kg</p>` : ''}
              ${prescription.temperature ? `<p><strong>Temperature:</strong> ${prescription.temperature} °F</p>` : ''}
              ${prescription.bloodPressureSystolic && prescription.bloodPressureDiastolic ? `<p><strong>Blood Pressure:</strong> ${prescription.bloodPressureSystolic}/${prescription.bloodPressureDiastolic} mmHg</p>` : ''}
            </div>` : ''}
          </div>
          
          <div class="section">
            <div class="section-title">Medications</div>
            <div class="medications">
              ${prescription.medications.map((med, index) => `
                <div class="medication">
                  <strong>${index + 1}. ${med.name}</strong><br>
                  <strong>Dosage:</strong> ${med.dosage}<br>
                  <strong>Frequency:</strong> ${med.frequency}<br>
                  <strong>Duration:</strong> ${med.duration}<br>
                  ${med.instructions ? `<strong>Instructions:</strong> ${med.instructions}<br>` : ''}
                </div>
              `).join('')}
            </div>
          </div>
          
          ${prescription.additionalNotes ? `
            <div class="section">
              <div class="section-title">Additional Notes</div>
              <p>${prescription.additionalNotes}</p>
            </div>
          ` : ''}
          
          ${prescription.followUpDate ? `
            <div class="section">
              <div class="section-title">Follow-up Date</div>
              <p>${new Date(prescription.followUpDate).toLocaleDateString()}</p>
            </div>
          ` : ''}
          
          <div class="footer">
            <p>This is a computer-generated prescription.</p>
            <p>Generated on ${new Date().toLocaleString()}</p>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">{t('ePrescription')}</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-6 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          {t('newPrescription')}
        </button>
      </div>

      {/* Create Prescription Form */}
      {showForm && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">{t('createNewPrescription')}</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{t('patient')} *</label>
                <select
                  name="patientId"
                  value={formData.patientId}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  <option value="">{t('selectPatient')}</option>
                  {patients.map(patient => (
                    <option key={patient._id} value={patient._id}>
                      {patient.name} - {patient.phone}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t('appointment')} *
                  <span className="text-xs text-blue-600 ml-2">({t('requiredForEmail')})</span>
                </label>
                <select
                  name="appointmentId"
                  value={formData.appointmentId}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  <option value="">{t('selectAppointment')}</option>
                  {appointments
                    .filter(apt => apt.patient?._id === formData.patientId && apt.status !== 'cancelled')
                    .map(apt => (
                      <option key={apt._id} value={apt._id}>
                        {t('token')} #{apt.tokenNumber} - {new Date(apt.date).toLocaleDateString()} - {apt.timeSlot} - {t('status')}: {apt.status === 'scheduled' ? t('scheduled') : apt.status === 'waiting' ? t('waiting') : apt.status === 'in-progress' ? t('inProgress') : t('completed')}
                      </option>
                    ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  {t('prescriptionEmailTip')}
                </p>
              </div>
            </div>

            {/* Vital Signs Section */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="text-lg font-semibold text-blue-900 mb-4 flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                {t('vitalSigns')}
              </h4>
              
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Weight */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('weight')} (kg)
                  </label>
                  <input
                    type="number"
                    name="weight"
                    value={formData.weight}
                    onChange={handleInputChange}
                    step="0.1"
                    min="0"
                    max="500"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                    placeholder={t('enterWeight')}
                  />
                </div>

                {/* Temperature */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('temperature')} (°F)
                  </label>
                  <input
                    type="number"
                    name="temperature"
                    value={formData.temperature}
                    onChange={handleInputChange}
                    step="0.1"
                    min="90"
                    max="110"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                    placeholder={t('enterTemperature')}
                  />
                </div>

                {/* Blood Pressure Systolic */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('systolicBP')} (mmHg)
                  </label>
                  <input
                    type="number"
                    name="bloodPressureSystolic"
                    value={formData.bloodPressureSystolic}
                    onChange={handleInputChange}
                    min="70"
                    max="250"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                    placeholder={t('enterSystolic')}
                  />
                </div>

                {/* Blood Pressure Diastolic */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('diastolicBP')} (mmHg)
                  </label>
                  <input
                    type="number"
                    name="bloodPressureDiastolic"
                    value={formData.bloodPressureDiastolic}
                    onChange={handleInputChange}
                    min="40"
                    max="150"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                    placeholder={t('enterDiastolic')}
                  />
                </div>
              </div>

              {/* Blood Pressure Display */}
              {(formData.bloodPressureSystolic || formData.bloodPressureDiastolic) && (
                <div className="mt-3 p-2 bg-white rounded border">
                  <span className="text-sm font-medium text-gray-700">{t('bloodPressureReading')}: </span>
                  <span className="font-semibold text-blue-600">
                    {formData.bloodPressureSystolic || '---'}/{formData.bloodPressureDiastolic || '---'} mmHg
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">{t('diagnosis')} *</label>
              <textarea
                name="diagnosis"
                value={formData.diagnosis}
                onChange={handleInputChange}
                required
                rows="3"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                placeholder={t('enterDiagnosis')}
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-medium text-gray-700">{t('medications')} *</label>
                <button
                  type="button"
                  onClick={addMedication}
                  className="text-sm text-red-600 hover:text-red-700 flex items-center gap-1"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  {t('addMedication')}
                </button>
              </div>

              {formData.medications.map((med, index) => (
                <div key={index} className="border border-gray-200 rounded-md p-4 mb-3 bg-gray-50">
                  <div className="flex justify-between items-center mb-3">
                    <span className="font-medium text-gray-700">{t('medication')} {index + 1}</span>
                    {formData.medications.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMedication(index)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>
                  
                  <div className="grid md:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder={`${t('medicineName')} *`}
                      value={med.name}
                      onChange={(e) => handleMedicationChange(index, 'name', e.target.value)}
                      required
                      className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                    <input
                      type="text"
                      placeholder={`${t('dosage')} *`}
                      value={med.dosage}
                      onChange={(e) => handleMedicationChange(index, 'dosage', e.target.value)}
                      required
                      className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                    <input
                      type="text"
                      placeholder={`${t('frequency')} *`}
                      value={med.frequency}
                      onChange={(e) => handleMedicationChange(index, 'frequency', e.target.value)}
                      required
                      className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                    <input
                      type="text"
                      placeholder={`${t('duration')} *`}
                      value={med.duration}
                      onChange={(e) => handleMedicationChange(index, 'duration', e.target.value)}
                      required
                      className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                    <input
                      type="text"
                      placeholder={t('instructions')}
                      value={med.instructions}
                      onChange={(e) => handleMedicationChange(index, 'instructions', e.target.value)}
                      className="md:col-span-2 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">{t('additionalNotes')}</label>
              <textarea
                name="additionalNotes"
                value={formData.additionalNotes}
                onChange={handleInputChange}
                rows="2"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                placeholder={t('additionalInstructions')}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">{t('followUpDate')}</label>
              <input
                type="date"
                name="followUpDate"
                value={formData.followUpDate}
                onChange={handleInputChange}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-red-600 text-white py-2 rounded-md hover:bg-red-700 disabled:bg-gray-400"
              >
                {loading ? t('creating') : t('createPrescription')}
              </button>
              <button
                type="button"
                onClick={() => { setShowForm(false); resetForm(); }}
                className="flex-1 bg-gray-300 text-gray-700 py-2 rounded-md hover:bg-gray-400"
              >
                {t('cancel')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Prescriptions List */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4">{t('recentPrescriptions')}</h3>
        {prescriptions.length === 0 ? (
          <p className="text-gray-600 text-center py-8">{t('noPrescriptionsYet')}</p>
        ) : (
          <div className="space-y-3">
            {prescriptions.map((prescription) => (
              <div key={prescription._id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="font-semibold text-gray-800">{prescription.prescriptionNumber}</span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        prescription.status === 'active' ? 'bg-green-100 text-green-800' :
                        prescription.status === 'completed' ? 'bg-blue-100 text-blue-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {prescription.status === 'active' ? t('active') : prescription.status}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">
                      <strong>{t('patient')}:</strong> {prescription.patient?.name} ({prescription.patient?.age} {t('years')}, {prescription.patient?.gender})
                    </p>
                    <p className="text-sm text-gray-600">
                      <strong>{t('diagnosis')}:</strong> {prescription.diagnosis}
                    </p>
                    {/* Vital Signs Summary */}
                    {(prescription.weight || prescription.temperature || prescription.bloodPressureSystolic || prescription.bloodPressureDiastolic) && (
                      <div className="text-xs text-blue-600 mt-1 flex flex-wrap gap-3">
                        {prescription.weight && (
                          <span>⚖️ {prescription.weight}kg</span>
                        )}
                        {prescription.temperature && (
                          <span>🌡️ {prescription.temperature}°F</span>
                        )}
                        {(prescription.bloodPressureSystolic && prescription.bloodPressureDiastolic) && (
                          <span>🩺 {prescription.bloodPressureSystolic}/{prescription.bloodPressureDiastolic}</span>
                        )}
                      </div>
                    )}
                    <p className="text-sm text-gray-500">
                      {new Date(prescription.createdAt).toLocaleDateString()} at {new Date(prescription.createdAt).toLocaleTimeString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => viewPrescription(prescription)}
                      className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
                    >
                      {t('view')}
                    </button>
                    <button
                      onClick={() => printPrescription(prescription)}
                      className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700"
                    >
                      {t('print')}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* View Prescription Modal */}
      {selectedPrescription && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-800">{selectedPrescription.prescriptionNumber}</h3>
                  <p className="text-sm text-gray-600">Created: {new Date(selectedPrescription.createdAt).toLocaleString()}</p>
                </div>
                <button onClick={() => setSelectedPrescription(null)} className="text-gray-500 hover:text-gray-700">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="border-l-4 border-blue-500 pl-4">
                    <p className="text-sm font-medium text-gray-600">Patient</p>
                    <p className="text-lg font-semibold text-gray-800">{selectedPrescription.patient?.name}</p>
                    <p className="text-sm text-gray-600">{selectedPrescription.patient?.age} yrs, {selectedPrescription.patient?.gender}</p>
                    <p className="text-sm text-gray-600">{selectedPrescription.patient?.phone}</p>
                  </div>

                  <div className="border-l-4 border-red-500 pl-4">
                    <p className="text-sm font-medium text-gray-600">Doctor</p>
                    <p className="text-lg font-semibold text-gray-800">Dr. {selectedPrescription.doctor?.name}</p>
                    <p className="text-sm text-gray-600">{selectedPrescription.doctor?.specialization}</p>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-600 mb-1">Diagnosis</p>
                  <p className="text-gray-800 bg-gray-50 p-3 rounded">{selectedPrescription.diagnosis}</p>
                  
                  {/* Vital Signs */}
                  {(selectedPrescription.weight || selectedPrescription.temperature || selectedPrescription.bloodPressureSystolic || selectedPrescription.bloodPressureDiastolic) && (
                    <>
                      <p className="text-sm font-medium text-gray-600 mb-1 mt-4">Vital Signs</p>
                      <div className="bg-blue-50 p-3 rounded grid md:grid-cols-2 gap-2">
                        {selectedPrescription.weight && (
                          <div className="text-sm">
                            <span className="font-medium text-gray-700">Weight:</span> {selectedPrescription.weight} kg
                          </div>
                        )}
                        {selectedPrescription.temperature && (
                          <div className="text-sm">
                            <span className="font-medium text-gray-700">Temperature:</span> {selectedPrescription.temperature} °F
                          </div>
                        )}
                        {(selectedPrescription.bloodPressureSystolic && selectedPrescription.bloodPressureDiastolic) && (
                          <div className="text-sm md:col-span-2">
                            <span className="font-medium text-gray-700">Blood Pressure:</span> {selectedPrescription.bloodPressureSystolic}/{selectedPrescription.bloodPressureDiastolic} mmHg
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-600 mb-2">Medications</p>
                  <div className="space-y-2">
                    {selectedPrescription.medications.map((med, index) => (
                      <div key={index} className="bg-gray-50 p-3 rounded border-l-4 border-green-500">
                        <p className="font-semibold text-gray-800">{index + 1}. {med.name}</p>
                        <p className="text-sm text-gray-600"><strong>Dosage:</strong> {med.dosage}</p>
                        <p className="text-sm text-gray-600"><strong>Frequency:</strong> {med.frequency}</p>
                        <p className="text-sm text-gray-600"><strong>Duration:</strong> {med.duration}</p>
                        {med.instructions && (
                          <p className="text-sm text-gray-600"><strong>Instructions:</strong> {med.instructions}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {selectedPrescription.additionalNotes && (
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">Additional Notes</p>
                    <p className="text-gray-800 bg-gray-50 p-3 rounded">{selectedPrescription.additionalNotes}</p>
                  </div>
                )}

                {selectedPrescription.followUpDate && (
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">Follow-up Date</p>
                    <p className="text-gray-800 bg-gray-50 p-3 rounded">
                      {new Date(selectedPrescription.followUpDate).toLocaleDateString()}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => printPrescription(selectedPrescription)}
                  className="flex-1 bg-green-600 text-white py-2 rounded-md hover:bg-green-700"
                >
                  Print Prescription
                </button>
                <button
                  onClick={() => setSelectedPrescription(null)}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 rounded-md hover:bg-gray-400"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EPrescription;
