import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import NotificationBell from './components/NotificationBell';
import LanguageSwitcher from './components/LanguageSwitcher';
import Loader from './components/Loader';
import { useTranslation } from 'react-i18next';
import { AuthProvider } from './context/AuthContext';
import { NotificationsProvider, NotificationsContext } from './context/NotificationsContext';

// Lazy load pages
const LandingPage = lazy(() => import('./pages/LandingPage'));
const WeatherPage = lazy(() => import('./pages/WeatherPage'));
const PollutionPage = lazy(() => import('./pages/PollutionPage'));
const PredictionsPage = lazy(() => import('./pages/PredictionsPage'));
const VerifiedNewsPage = lazy(() => import('./pages/VerifiedNewsPage'));
const HazardsPage = lazy(() => import('./pages/HazardsPage'));
const CommunityPage = lazy(() => import('./pages/CommunityPage'));
const EventsPage = lazy(() => import('./pages/EventsPage'));
const MapsPage = lazy(() => import('./pages/MapsPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const SignupPage = lazy(() => import('./pages/SignupPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const ManagementPage = lazy(() => import('./pages/ManagementPage'));

function App() {
  const { t } = useTranslation();
  const TopRightUI = () => {
    const { unreadCount, showLoginBanner, dismissLoginBanner } = React.useContext(NotificationsContext);
    return (
      <>
        {showLoginBanner && unreadCount > 0 && (
          <div className="fixed top-0 left-0 right-0 z-[60] flex justify-center px-4">
            <div className="mt-3 inline-flex items-center gap-3 px-4 py-2 rounded-xl bg-white/80 backdrop-blur border border-teal-200 shadow-lg">
              <span className="text-sm font-semibold text-gray-800">{t('common.newNotifications')}</span>
              <span className="inline-flex items-center justify-center text-xs font-bold px-2 h-6 rounded-full bg-teal-600 text-white">{unreadCount}</span>
              <button className="text-xs text-teal-700 hover:underline" onClick={dismissLoginBanner}>{t('common.dismiss')}</button>
            </div>
          </div>
        )}
        <div className="fixed top-4 right-4 z-[70] flex items-center gap-2">
          <LanguageSwitcher compact />
          <NotificationBell />
        </div>
      </>
    );
  };
  return (
    <AuthProvider>
      <NotificationsProvider>
        <Router>
          <div className="min-h-screen bg-gray-50">
            <Sidebar />
            <TopRightUI />
            <main className="lg:ml-64">
              <Suspense fallback={<Loader />}>
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/weather" element={<WeatherPage />} />
                  <Route path="/pollution" element={<PollutionPage />} />
                  <Route path="/predictions" element={<PredictionsPage />} />
                  <Route path="/hazards" element={<HazardsPage />} />
                  <Route path="/maps" element={<MapsPage />} />
                  <Route path="/news" element={<VerifiedNewsPage />} />
                  <Route path="/community" element={<CommunityPage />} />
                  <Route path="/events" element={<EventsPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/signup" element={<SignupPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/management" element={<ManagementPage />} />
                </Routes>
              </Suspense>
            </main>
          </div>
        </Router>
      </NotificationsProvider>
    </AuthProvider>
  );
}

export default App;
