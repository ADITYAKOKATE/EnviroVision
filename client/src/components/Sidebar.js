import React, { useState, useContext } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Home,
  Cloud,
  Wind,
  AlertTriangle,
  Newspaper,
  Users,
  Calendar,
  Menu,
  X,
  Shield,
  Zap,
  MapPin,
  Settings
} from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from './LanguageSwitcher';
// Notification bell moved to global top-right in App

const Sidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { t } = useTranslation();
  const { user, logout } = useContext(AuthContext);
  const location = useLocation();

  const menuItems = [
    { path: '/', icon: Home, label: t('nav.home'), color: 'text-blue-600' },
    { path: '/weather', icon: Cloud, label: t('nav.weather'), color: 'text-cyan-600' },
    { path: '/pollution', icon: Wind, label: t('nav.airQuality'), color: 'text-orange-600' },
    { path: '/predictions', icon: Wind, label: 'AI Predictions', color: 'text-indigo-600' },
    { path: '/hazards', icon: AlertTriangle, label: 'Live Hazards', color: 'text-rose-600' },
    { path: '/maps', icon: MapPin, label: t('nav.maps'), color: 'text-teal-600' },
    { path: '/news', icon: Shield, label: 'Verified News', color: 'text-emerald-600' },
    { path: '/community', icon: Users, label: t('nav.community'), color: 'text-green-600' },
    { path: '/events', icon: Calendar, label: t('nav.events'), color: 'text-purple-600' },
  ];

  // admin-specific items are rendered in a dedicated section below

  const isActive = (path) => {
    return location.pathname === path;
  };

  return (
    <>
      {/* Mobile menu button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-md bg-white shadow-lg"
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed top-0 left-0 h-full w-64 bg-white shadow-xl z-50 transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0 flex flex-col overflow-y-auto
      `}>
        {/* Logo */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">{t('common.appName')}</h1>
                <p className="text-sm text-gray-500">{t('common.environmentalIntelligence')}</p>
              </div>
            </div>
            <div className="shrink-0" />
          </div>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-2 flex-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={`
                  flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 group
                  ${isActive(item.path)
                    ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }
                `}
              >
                <Icon
                  size={20}
                  className={`
                    ${isActive(item.path) ? item.color : 'text-gray-400 group-hover:text-gray-600'}
                  `}
                />
                <span className="font-medium">{item.label}</span>
                {isActive(item.path) && (
                  <div className="ml-auto w-2 h-2 bg-blue-600 rounded-full animate-pulse" />
                )}
              </Link>
            );
          })}

          {/* Admin section */}
          {user && user.role === 'admin' && (
            <div className="pt-4 mt-4 border-t border-gray-200">
              <div className="px-4 pb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">{t('nav.management')}</div>
              <Link
                to="/management"
                onClick={() => setIsOpen(false)}
                className={`
                  flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 group
                  ${isActive('/management')
                    ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }
                `}
              >
                <Settings
                  size={20}
                  className={`${isActive('/management') ? 'text-indigo-600' : 'text-gray-400 group-hover:text-gray-600'}`}
                />
                <span className="font-medium">{t('nav.management')}</span>
                {isActive('/management') && (
                  <div className="ml-auto w-2 h-2 bg-blue-600 rounded-full animate-pulse" />
                )}
              </Link>
            </div>
          )}
        </nav>

        {/* Bottom section */}
        <div className="sticky bottom-0 left-0 right-0 p-4 border-t border-gray-200 bg-white">
          <div className="space-y-3">
            <div className="p-3 border rounded-lg bg-white">
              <LanguageSwitcher />
            </div>
            <div className="flex items-center space-x-3 p-3 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                <Zap className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">{t('common.liveUpdates')}</p>
                <p className="text-xs text-gray-500">{t('common.realtimeData')}</p>
              </div>
            </div>
            <div className="p-3 border rounded-lg bg-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 text-white flex items-center justify-center text-sm font-bold">
                  {(user?.guest ? 'G' : (user?.name?.[0] || 'U')).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{user?.guest ? t('common.guest') : user?.name}</p>
                  <p className="text-xs text-gray-500 truncate">{user?.guest ? t('common.browsingAsGuest') : (user?.email || '')}</p>
                </div>
              </div>
              {user?.guest ? (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Link to="/login" onClick={() => setIsOpen(false)} className="px-3 py-2 rounded-md bg-blue-600 text-white text-xs text-center">{t('common.login')}</Link>
                  <Link to="/signup" onClick={() => setIsOpen(false)} className="px-3 py-2 rounded-md bg-gray-100 text-gray-800 text-xs text-center">{t('common.signup')}</Link>
                </div>
              ) : (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Link to="/profile" onClick={() => setIsOpen(false)} className="px-3 py-2 rounded-md bg-gray-100 text-gray-800 text-xs text-center">{t('common.profile')}</Link>
                  <button onClick={() => { logout(); setIsOpen(false); }} className="px-3 py-2 rounded-md bg-red-600 text-white text-xs">{t('common.logout')}</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
