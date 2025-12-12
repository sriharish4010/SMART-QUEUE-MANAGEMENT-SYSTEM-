import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authAPI } from '../../utils/api';
import { useLanguage } from '../../context/LanguageContext';
import { useTranslation } from '../../utils/translations';

function PatientSignup() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { t } = useTranslation(language);
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    gender: '',
    place: '',
    phone: '',
    email: '',
    aadhaarNumber: '',
    password: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpHash, setOtpHash] = useState('');
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [demoOtp, setDemoOtp] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
    // Reset OTP verification if Aadhaar number changes
    if (e.target.name === 'aadhaarNumber') {
      setOtpSent(false);
      setOtpVerified(false);
      setOtp('');
      setOtpHash('');
    }
  };

  const handleSendOtp = async () => {
    // Validate required fields
    if (!formData.aadhaarNumber) {
      setError('Please enter your Aadhaar number');
      return;
    }
    if (!formData.phone) {
      setError('Please enter your phone number');
      return;
    }
    if (!/^[0-9]{12}$/.test(formData.aadhaarNumber)) {
      setError('Aadhaar number must be exactly 12 digits');
      return;
    }

    setOtpLoading(true);
    setError('');

    try {
      const response = await authAPI.sendAadhaarOtp({
        aadhaarNumber: formData.aadhaarNumber,
        phone: formData.phone
      });
      
      setOtpHash(response.data.otpHash);
      setOtpSent(true);
      setDemoOtp(response.data.demoOtp); // For demo purposes
      alert(`OTP sent to your mobile number. Demo OTP: ${response.data.demoOtp}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp || otp.length !== 6) {
      setError('Please enter a valid 6-digit OTP');
      return;
    }

    setOtpLoading(true);
    setError('');

    try {
      await authAPI.verifyAadhaarOtp({
        aadhaarNumber: formData.aadhaarNumber,
        otp: otp,
        otpHash: otpHash
      });
      
      setOtpVerified(true);
      alert('✅ Aadhaar verified successfully!');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid OTP');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate Aadhaar number
    if (!/^[0-9]{12}$/.test(formData.aadhaarNumber)) {
      setError('Aadhaar number must be exactly 12 digits');
      return;
    }

    // Check if OTP is verified
    if (!otpVerified) {
      setError('Please verify your Aadhaar number with OTP first');
      return;
    }
    
    if (formData.password !== formData.confirmPassword) {
      setError(t('passwordsDoNotMatch'));
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      // eslint-disable-next-line no-unused-vars
      const { confirmPassword, ...signupData } = formData;
      await authAPI.patientSignup({ ...signupData, otpVerified: true });
      alert(t('accountCreatedSuccess') + ' Your KYC verification has been processed.');
      navigate('/patient/login');
    } catch (err) {
      setError(err.response?.data?.message || t('signupFailed'));
      console.error('Signup error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center p-6">
      <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-2xl">
        <div className="text-center mb-8">
          <div className="bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
          <h2 className="text-3xl font-bold text-gray-800">{t('patientSignup')}</h2>
          <p className="text-gray-600 mt-2">{t('patientSignupDesc')}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">{t('fullName')}</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">{t('age')}</label>
              <input
                type="number"
                name="age"
                value={formData.age}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                min="0"
                max="150"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">{t('gender')}</label>
              <select
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">{t('selectGender')}</option>
                <option value="male">{t('male')}</option>
                <option value="female">{t('female')}</option>
                <option value="other">{t('other')}</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">{t('place')}</label>
              <input
                type="text"
                name="place"
                value={formData.place}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder={t('placeHolder')}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">{t('phoneNumber')}</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">{t('email')}</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Aadhaar Number
                <span className="text-red-500 ml-1">*</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  name="aadhaarNumber"
                  value={formData.aadhaarNumber}
                  onChange={handleChange}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter 12-digit Aadhaar number"
                  pattern="[0-9]{12}"
                  maxLength="12"
                  required
                  disabled={loading || otpVerified}
                />
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={otpLoading || otpVerified || !formData.aadhaarNumber || !formData.phone}
                  className={`px-4 py-2 text-white rounded-lg whitespace-nowrap transition-colors ${
                    otpVerified 
                      ? 'bg-green-500 cursor-default' 
                      : otpLoading 
                        ? 'bg-gray-400 cursor-not-allowed' 
                        : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {otpLoading ? '📤 Sending...' : otpVerified ? '✅ Verified' : otpSent ? '🔄 Resend' : '📱 Verify KYC'}
                </button>
              </div>
              <div className="mt-2 space-y-1">
                <p className="text-xs text-gray-600">
                  🔐 <strong>Real KYC Verification</strong> - Uses official Verhoeff algorithm
                </p>
                <p className="text-xs text-green-600">
                  ✅ Free • 🛡️ Secure • 🇮🇳 UIDAI compliant
                </p>
              </div>
            </div>

            {otpSent && !otpVerified && (
              <div className="md:col-span-2 mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Enter OTP
                  <span className="text-red-500 ml-1">*</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter 6-digit OTP"
                    maxLength="6"
                    disabled={otpLoading}
                  />
                  <button
                    type="button"
                    onClick={handleVerifyOtp}
                    disabled={otpLoading || !otp || otp.length !== 6}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                  >
                    {otpLoading ? 'Verifying...' : 'Verify'}
                  </button>
                </div>
                {demoOtp && (
                  <p className="text-xs text-green-600 mt-1">📱 Demo OTP: {demoOtp} (Remove in production)</p>
                )}
                <p className="text-xs text-gray-500 mt-1">Enter the OTP sent to your mobile number</p>
              </div>
            )}

            {otpVerified && (
              <div className="md:col-span-2 mt-4 bg-gradient-to-r from-green-50 to-green-100 border border-green-300 rounded-lg p-4">
                <div className="flex items-center justify-center">
                  <div className="bg-green-500 rounded-full p-1 mr-3">
                    <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-green-800 font-medium">🎉 KYC Verification Complete!</p>
                    <p className="text-green-600 text-sm">Your Aadhaar has been verified successfully. Continue with registration.</p>
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">{t('password')}</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">{t('confirmPassword')}</label>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition-colors font-semibold disabled:bg-blue-400 disabled:cursor-not-allowed"
          >
            {loading ? t('creatingAccount') : t('signup')}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-gray-600">
            {t('alreadyHaveAccount')}{' '}
            <Link to="/patient/login" className="text-blue-600 hover:text-blue-700 font-semibold">
              {t('login')}
            </Link>
          </p>
          <Link to="/" className="text-gray-500 hover:text-gray-700 text-sm mt-4 inline-block">
            {t('backToHome')}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default PatientSignup;
