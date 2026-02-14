import React from 'react';
import { motion } from 'framer-motion';
import { AuthContext } from '../context/AuthContext';
import { MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const ProfilePage = () => {
  const { user, updateProfile, logout } = React.useContext(AuthContext);
  const { t } = useTranslation();
  const [name, setName] = React.useState(user?.name || '');
  const [city, setCity] = React.useState(user?.location?.city || '');
  const [country, setCountry] = React.useState(user?.location?.country || '');
  const [phone, setPhone] = React.useState(user?.phone || '');
  const [saving, setSaving] = React.useState(false);
  const [msg, setMsg] = React.useState('');

  React.useEffect(() => {
    setName(user?.name || '');
    setCity(user?.location?.city || '');
    setCountry(user?.location?.country || '');
    setPhone(user?.phone || '');
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault(); setMsg(''); setSaving(true);
    try {
      await updateProfile({ name, location: { city, country }, phone });
      setMsg(t('profile.updated'));
    } catch {
      setMsg(t('profile.failedUpdate'));
    }
    setSaving(false);
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 to-fuchsia-100 p-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="max-w-3xl mx-auto bg-white rounded-3xl shadow-xl p-8 border border-fuchsia-100">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-r from-fuchsia-500 to-violet-500 flex items-center justify-center text-white text-xl font-bold">
            {name ? name[0].toUpperCase() : 'U'}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{t('profile.yourProfile')}</h1>
            <p className="text-gray-600">{t('profile.manageInfo')}</p>
          </div>
          <div className="ml-auto">
            <button onClick={logout} className="px-4 py-2 rounded-xl border hover:bg-gray-50">{t('profile.logOut')}</button>
          </div>
        </div>

        {user.guest && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-800">{t('profile.browsingGuestBanner')}</div>
        )}

        <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="text-sm text-gray-600">{t('profile.fullName')}</label>
            <input className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-fuchsia-400" value={name} onChange={e => setName(e.target.value)} required />
          </div>
          <div className="col-span-2">
            <label className="text-sm text-gray-600">{t('profile.phone')}</label>
            <input className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-fuchsia-400" value={phone} onChange={e => setPhone(e.target.value)} />
          </div>
          <div>
            <label className="text-sm text-gray-600">{t('profile.city')}</label>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-fuchsia-600" />
              <input className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-fuchsia-400" value={city} onChange={e => setCity(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="text-sm text-gray-600">{t('profile.country')}</label>
            <input className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-fuchsia-400" value={country} onChange={e => setCountry(e.target.value)} />
          </div>
          <div className="col-span-2 flex items-center gap-3 mt-2">
            <button type="submit" className="px-5 py-3 rounded-xl bg-gradient-to-r from-fuchsia-500 to-violet-500 text-white font-semibold shadow hover:from-fuchsia-600 hover:to-violet-600 disabled:opacity-60" disabled={saving}>{saving ? t('profile.saving') : t('profile.saveChanges')}</button>
            {msg && <span className="text-sm text-gray-600">{msg}</span>}
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default ProfilePage;


