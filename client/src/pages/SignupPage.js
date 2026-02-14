import React from 'react';
import { motion } from 'framer-motion';
import { AuthContext } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';

const SignupPage = () => {
  const { signup, continueAsGuest } = React.useContext(AuthContext);
  const { t } = useTranslation();
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [error, setError] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      await signup(name, email, password, phone);
      navigate('/');
    } catch (e) {
      setError(e?.response?.data?.message || 'Signup failed');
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
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 p-8 flex items-center justify-center">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="w-full max-w-md bg-white rounded-3xl shadow-xl p-8 border border-emerald-100">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">{t('auth.createAccount')}</h1>
        <p className="text-gray-600 mb-6">{t('auth.joinApp')}</p>
        {error && <div className="bg-red-100 text-red-700 rounded-lg px-4 py-2 mb-4 font-semibold">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="text" placeholder={t('auth.fullName')} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-400" value={name} onChange={e => setName(e.target.value)} required />
          <input type="email" placeholder={t('auth.email')} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-400" value={email} onChange={e => setEmail(e.target.value)} required />
          <input type="tel" placeholder={t('auth.phoneNumber')} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-400" value={phone} onChange={e => setPhone(e.target.value)} />
          <input type="password" placeholder={t('auth.password')} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-400" value={password} onChange={e => setPassword(e.target.value)} required />
          <button type="submit" className="w-full px-4 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 text-white font-semibold shadow hover:from-emerald-600 hover:to-green-600 disabled:opacity-60" disabled={loading}>{loading ? t('auth.creating') : t('auth.signUp')}</button>
        </form>
        <div className="mt-4 flex items-center gap-2">
          <button className="px-4 py-3 rounded-xl border w-full hover:bg-gray-50" onClick={handleGuest} disabled={loading}>{t('auth.continueAsGuest')}</button>
        </div>
        <div className="mt-4 text-sm text-gray-600">{t('auth.alreadyHave')} <Link to="/login" className="text-emerald-600 font-semibold">{t('auth.logInLink')}</Link></div>
      </motion.div>
    </div>
  );
};

export default SignupPage;


