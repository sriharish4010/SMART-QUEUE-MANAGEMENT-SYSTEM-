import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../utils/api';
import { useLanguage } from '../../context/LanguageContext';
import { useTranslation } from '../../utils/translations';

function DoctorLogin() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { language } = useLanguage();
  const { t } = useTranslation(language);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMessage, setResetMessage] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetStep, setResetStep] = useState('email'); // 'email', 'code', 'password'
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const response = await authAPI.doctorLogin(formData);
      login(response.data.user, response.data.token);
      navigate('/doctor/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
      console.error('Login error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setResetLoading(true);
    setResetError('');
    setResetMessage('');

    try {
      const response = await fetch('http://localhost:5000/api/doctor/auth/forgot-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: resetEmail }),
      });

      const data = await response.json();

      if (response.ok) {
        setResetMessage('Verification code sent to your email');
        setResetStep('code');
      } else {
        setResetError(data.message || 'Error sending verification code');
      }
    } catch (error) {
      console.error('Forgot password error:', error);
      setResetError('Network error. Please try again.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleVerifyCode = async (e) => {
    e.preventDefault();
    setResetLoading(true);
    setResetError('');
    setResetMessage('');

    try {
      const response = await fetch('http://localhost:5000/api/doctor/auth/validate-verification-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          email: resetEmail, 
          code: verificationCode 
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setResetMessage('Code verified successfully!');
        setResetStep('password');
      } else {
        setResetError(data.message || 'Invalid verification code');
      }
    } catch (error) {
      console.error('Verify code error:', error);
      setResetError('Network error. Please try again.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    
    if (newPassword !== confirmPassword) {
      setResetError('Passwords do not match');
      return;
    }
    
    if (newPassword.length < 6) {
      setResetError('Password must be at least 6 characters');
      return;
    }

    setResetLoading(true);
    setResetError('');
    setResetMessage('');

    try {
      const response = await fetch('http://localhost:5000/api/doctor/auth/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          email: resetEmail, 
          code: verificationCode,
          password: newPassword 
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setResetMessage('Password reset successfully!');
        setTimeout(() => {
          setShowForgotPassword(false);
          setResetEmail('');
          setVerificationCode('');
          setNewPassword('');
          setConfirmPassword('');
          setResetStep('email');
          setResetMessage('');
        }, 2000);
      } else {
        setResetError(data.message || 'Error resetting password');
      }
    } catch (error) {
      console.error('Reset password error:', error);
      setResetError('Network error. Please try again.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleBackStep = () => {
    if (resetStep === 'code') {
      setResetStep('email');
    } else if (resetStep === 'password') {
      setResetStep('code');
    }
    setResetError('');
    setResetMessage('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center p-6">
      <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
          <h2 className="text-3xl font-bold text-gray-800">{t('doctorLogin')}</h2>
          <p className="text-gray-600 mt-2">{t('doctorLoginDesc')}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('email')}</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              placeholder={t('emailPlaceholder')}
              required
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('password')}</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              placeholder={t('passwordPlaceholder')}
              required
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 transition-colors font-semibold disabled:bg-green-400 disabled:cursor-not-allowed"
          >
            {loading ? t('loggingIn') : t('login')}
          </button>

          <button
            type="button"
            onClick={() => setShowForgotPassword(true)}
            className="w-full text-green-600 hover:text-green-700 text-sm font-medium py-2"
          >
            Forgot Password?
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-gray-600">
            {t('dontHaveAccount')}{' '}
            <Link to="/doctor/signup" className="text-green-600 hover:text-green-700 font-semibold">
              {t('signup')}
            </Link>
          </p>
          <Link to="/" className="text-gray-500 hover:text-gray-700 text-sm mt-4 inline-block">
            {t('backToHome')}
          </Link>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotPassword && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
            {/* Step 1: Email Input */}
            {resetStep === 'email' && (
              <div>
                <h3 className="text-lg font-semibold mb-4">Enter Your Email</h3>
                <form onSubmit={handleForgotPassword}>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t('email')}
                    </label>
                    <input
                      type="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder={t('emailPlaceholder')}
                      required
                      disabled={resetLoading}
                    />
                  </div>
                  {resetError && <p className="text-red-600 text-sm mb-4">{resetError}</p>}
                  {resetMessage && <p className="text-green-600 text-sm mb-4">{resetMessage}</p>}
                  <div className="flex space-x-3">
                    <button
                      type="button"
                      onClick={() => setShowForgotPassword(false)}
                      className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                      disabled={resetLoading}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:bg-green-400"
                      disabled={resetLoading || !resetEmail}
                    >
                      {resetLoading ? 'Sending...' : 'Send Code'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Step 2: Code Verification */}
            {resetStep === 'code' && (
              <div>
                <h3 className="text-lg font-semibold mb-4">Enter Verification Code</h3>
                <p className="text-gray-600 text-sm mb-4">
                  We sent a 6-digit code to {resetEmail}
                </p>
                <form onSubmit={handleVerifyCode}>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Verification Code
                    </label>
                    <input
                      type="text"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-center text-lg tracking-wider"
                      placeholder="000000"
                      maxLength={6}
                      required
                      disabled={resetLoading}
                    />
                  </div>
                  {resetError && <p className="text-red-600 text-sm mb-4">{resetError}</p>}
                  {resetMessage && <p className="text-green-600 text-sm mb-4">{resetMessage}</p>}
                  <div className="flex space-x-3">
                    <button
                      type="button"
                      onClick={handleBackStep}
                      className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                      disabled={resetLoading}
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:bg-green-400"
                      disabled={resetLoading || verificationCode.length !== 6}
                    >
                      {resetLoading ? 'Verifying...' : 'Verify Code'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Step 3: New Password */}
            {resetStep === 'password' && (
              <div>
                <h3 className="text-lg font-semibold mb-4">Set New Password</h3>
                <form onSubmit={handleResetPassword}>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      New Password
                    </label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="Enter new password"
                      minLength={6}
                      required
                      disabled={resetLoading}
                    />
                  </div>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Confirm Password
                    </label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="Confirm new password"
                      minLength={6}
                      required
                      disabled={resetLoading}
                    />
                  </div>
                  {resetError && <p className="text-red-600 text-sm mb-4">{resetError}</p>}
                  {resetMessage && <p className="text-green-600 text-sm mb-4">{resetMessage}</p>}
                  <div className="flex space-x-3">
                    <button
                      type="button"
                      onClick={handleBackStep}
                      className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                      disabled={resetLoading}
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:bg-green-400"
                      disabled={resetLoading || !newPassword || !confirmPassword}
                    >
                      {resetLoading ? 'Resetting...' : 'Reset Password'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default DoctorLogin;
