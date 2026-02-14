import React from 'react';
import { motion } from 'framer-motion';
import { AuthContext } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';

const LoginPage = () => {
  const { login, continueAsGuest } = React.useContext(AuthContext);
  const { t } = useTranslation();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (e) {
      setError(e?.response?.data?.message || 'Login failed');
    }
    setLoading(false);
  };

  const handleGuest = async () => {
    setLoading(true);
    await continueAsGuest();
    setLoading(false);
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8 flex items-center justify-center">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="w-full max-w-md bg-white rounded-3xl shadow-xl p-8 border border-blue-100">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">{t('auth.welcomeBack')}</h1>
        <p className="text-gray-600 mb-6">{t('auth.loginOrGuest')}</p>
        {error && <div className="bg-red-100 text-red-700 rounded-lg px-4 py-2 mb-4 font-semibold">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="email" placeholder={t('auth.email')} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-400" value={email} onChange={e => setEmail(e.target.value)} required />
          <input type="password" placeholder={t('auth.password')} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-400" value={password} onChange={e => setPassword(e.target.value)} required />
          <button type="submit" className="w-full px-4 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 text-white font-semibold shadow hover:from-blue-600 hover:to-indigo-600 disabled:opacity-60" disabled={loading}>{loading ? t('auth.loggingIn') : t('auth.logIn')}</button>
        </form>
        <div className="mt-4 flex items-center gap-2">
          <button className="px-4 py-3 rounded-xl border w-full hover:bg-gray-50" onClick={handleGuest} disabled={loading}>{t('auth.continueAsGuest')}</button>
        </div>
        <div className="mt-4 text-sm text-gray-600">{t('auth.dontHaveAccount')} <Link to="/signup" className="text-blue-600 font-semibold">{t('auth.signUp')}</Link></div>
      </motion.div>
    </div>
  );
};

export default LoginPage;


