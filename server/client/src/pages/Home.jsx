import { Link } from 'react-router-dom';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useLanguage } from '../context/LanguageContext';
import { useTranslation } from '../utils/translations';

function Home() {
  const { language } = useLanguage();
  const { t } = useTranslation(language);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-md">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-indigo-600">{t('appTitle')}</h1>
            <p className="text-gray-600">{t('appSubtitle')}</p>
          </div>
          <LanguageSwitcher />
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-12">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-gray-800 mb-4">{t('welcome')}</h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            {t('welcomeDesc')}
          </p>
        </div>

        {/* Role Selection Cards */}
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {/* Admin Card */}
          <div className="bg-white rounded-lg shadow-lg p-8 hover:shadow-xl transition-shadow">
            <div className="text-center">
              <div className="bg-red-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-gray-800 mb-2">{t('admin')}</h3>
              <p className="text-gray-600 mb-6">{t('adminDesc')}</p>
              <div className="space-y-3">
                <Link to="/admin/login" className="block w-full bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 transition-colors">
                  {t('login')}
                </Link>
                <Link to="/admin/signup" className="block w-full border border-red-600 text-red-600 py-2 rounded-lg hover:bg-red-50 transition-colors">
                  {t('signup')}
                </Link>
              </div>
            </div>
          </div>

          {/* Doctor Card */}
          <div className="bg-white rounded-lg shadow-lg p-8 hover:shadow-xl transition-shadow">
            <div className="text-center">
              <div className="bg-green-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-gray-800 mb-2">{t('doctor')}</h3>
              <p className="text-gray-600 mb-6">{t('doctorDesc')}</p>
              <div className="space-y-3">
                <Link to="/doctor/login" className="block w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition-colors">
                  {t('login')}
                </Link>
                <Link to="/doctor/signup" className="block w-full border border-green-600 text-green-600 py-2 rounded-lg hover:bg-green-50 transition-colors">
                  {t('signup')}
                </Link>
              </div>
            </div>
          </div>

          {/* Patient Card */}
          <div className="bg-white rounded-lg shadow-lg p-8 hover:shadow-xl transition-shadow">
            <div className="text-center">
              <div className="bg-blue-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-gray-800 mb-2">{t('patient')}</h3>
              <p className="text-gray-600 mb-6">{t('patientDesc')}</p>
              <div className="space-y-3">
                <Link to="/patient/login" className="block w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors">
                  {t('login')}
                </Link>
                <Link to="/patient/signup" className="block w-full border border-blue-600 text-blue-600 py-2 rounded-lg hover:bg-blue-50 transition-colors">
                  {t('signup')}
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Features Section */}
        <div className="mt-20">
          <h3 className="text-3xl font-bold text-center text-gray-800 mb-12">{t('keyFeatures')}</h3>
          <div className="grid md:grid-cols-4 gap-6 max-w-6xl mx-auto">
            <div className="bg-white p-6 rounded-lg shadow-md text-center">
              <div className="text-indigo-600 text-4xl mb-3">⏱️</div>
              <h4 className="font-bold text-lg mb-2">{t('realTimeQueue')}</h4>
              <p className="text-gray-600 text-sm">{t('realTimeQueueDesc')}</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-md text-center">
              <div className="text-indigo-600 text-4xl mb-3">🗓️</div>
              <h4 className="font-bold text-lg mb-2">{t('smartBooking')}</h4>
              <p className="text-gray-600 text-sm">{t('smartBookingDesc')}</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-md text-center">
              <div className="text-indigo-600 text-4xl mb-3">📍</div>
              <h4 className="font-bold text-lg mb-2">{t('locationTracking')}</h4>
              <p className="text-gray-600 text-sm">{t('locationTrackingDesc')}</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-md text-center">
              <div className="text-indigo-600 text-4xl mb-3">🌐</div>
              <h4 className="font-bold text-lg mb-2">{t('multiLanguage')}</h4>
              <p className="text-gray-600 text-sm">{t('multiLanguageDesc')}</p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-gray-800 text-white mt-20 py-8">
        <div className="container mx-auto px-6 text-center">
          <p>{t('copyright')}</p>
        </div>
      </footer>
    </div>
  );
}

export default Home;
