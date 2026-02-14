import React from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { Megaphone, Image as ImageIcon, Globe2, MapPin, Clock, AlertCircle, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

function Input({ label, ...props }) {
  return (
    <label className="block text-sm">
      <span className="text-gray-700">{label}</span>
      <input {...props} className={`mt-1 w-full border rounded-md px-3 py-2 text-sm ${props.className||''}`} />
    </label>
  );
}

function Textarea({ label, ...props }) {
  return (
    <label className="block text-sm">
      <span className="text-gray-700">{label}</span>
      <textarea {...props} className={`mt-1 w-full border rounded-md px-3 py-2 text-sm ${props.className||''}`} />
    </label>
  );
}

export default function ManagementPage() {
  const { user, token } = React.useContext(AuthContext);
  const { t } = useTranslation();
  const [title, setTitle] = React.useState('');
  const [message, setMessage] = React.useState('');
  const [severity, setSeverity] = React.useState('info');
  const [scope, setScope] = React.useState('global');
  const [city, setCity] = React.useState('');
  const [posting, setPosting] = React.useState(false);
  const [feedback, setFeedback] = React.useState('');

  const [postText, setPostText] = React.useState('');
  const [postScope, setPostScope] = React.useState('global');
  const [postCity, setPostCity] = React.useState('');
  const [postFiles, setPostFiles] = React.useState([]);
  const [postLoading, setPostLoading] = React.useState(false);
  const serverBase = React.useMemo(() => process.env.REACT_APP_SERVER_URL || 'http://localhost:5000', []);

  const [recentAlerts, setRecentAlerts] = React.useState([]);
  const [recentPosts, setRecentPosts] = React.useState([]);
  const [loadingAlerts, setLoadingAlerts] = React.useState(false);
  const [loadingPosts, setLoadingPosts] = React.useState(false);

  const isAdmin = user && user.role === 'admin';

  React.useEffect(() => {
    if (!isAdmin || !token) return;
    async function loadRecent() {
      setLoadingAlerts(true);
      setLoadingPosts(true);
      try {
        const [alertsRes, postsRes] = await Promise.all([
          axios.get('/api/alerts/my', { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: { alerts: [] } })),
          axios.get('/api/community/posts/my', { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: { posts: [] } }))
        ]);
        setRecentAlerts(alertsRes.data?.alerts || []);
        setRecentPosts(postsRes.data?.posts || []);
      } catch (e) {
        console.error('Failed to load recent items', e);
      } finally {
        setLoadingAlerts(false);
        setLoadingPosts(false);
      }
    }
    loadRecent();
  }, [isAdmin, token]);

  React.useEffect(() => {
    if (feedback?.includes('successfully') || feedback?.includes('published')) {
      setTimeout(() => {
        if (!isAdmin || !token) return;
        async function refresh() {
          try {
            const [alertsRes, postsRes] = await Promise.all([
              axios.get('/api/alerts/my', { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: { alerts: [] } })),
              axios.get('/api/community/posts/my', { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: { posts: [] } }))
            ]);
            setRecentAlerts(alertsRes.data?.alerts || []);
            setRecentPosts(postsRes.data?.posts || []);
          } catch (e) {}
        }
        refresh();
      }, 500);
    }
  }, [feedback, isAdmin, token]);

  async function deleteAlert(alertId) {
    if (!window.confirm(t('management.deleteAlertConfirm'))) return;
    try {
      await axios.delete(`/api/alerts/${alertId}`, { headers: { Authorization: `Bearer ${token}` } });
      setRecentAlerts(prev => prev.filter(a => a._id !== alertId));
      setFeedback(t('management.deletedAlert'));
    } catch (e) {
      setFeedback(e?.response?.data?.error || 'Failed to delete alert');
    }
  }

  async function deletePost(postId) {
    if (!window.confirm(t('management.deletePostConfirm'))) return;
    try {
      await axios.delete(`/api/community/posts/${postId}`, { headers: { Authorization: `Bearer ${token}` } });
      setRecentPosts(prev => prev.filter(p => p._id !== postId));
      setFeedback(t('management.deletedPost'));
    } catch (e) {
      setFeedback(e?.response?.data?.error || 'Failed to delete post');
    }
  }

  async function submitAlert(e) {
    e.preventDefault();
    setFeedback('');
    setPosting(true);
    try {
      const body = { title, message, severity, scope };
      if (scope === 'city') body.city = city;
      await axios.post('/api/alerts', body, { headers: { Authorization: `Bearer ${token}` } });
      setFeedback('Alert posted successfully');
      setTitle(''); setMessage(''); setSeverity('info'); setScope('global'); setCity('');
    } catch (e) {
      setFeedback(e?.response?.data?.error || 'Failed to post alert');
    } finally {
      setPosting(false);
    }
  }

  async function submitCommunityPost(e) {
    e.preventDefault();
    setPostLoading(true);
    setFeedback('');
    try {
      let media = [];
      if (postFiles.length) {
        const form = new FormData();
        postFiles.forEach(f => form.append('files', f));
        const res = await axios.post(`${serverBase}/api/uploads/chat`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
        media = res.data?.media || [];
      }
      await axios.post('/api/community/posts', { text: postText, media, scope: postScope, city: postScope==='city' ? postCity : '' }, { headers: { Authorization: `Bearer ${token}` } });
      setFeedback('Community post published');
      setPostText(''); setPostFiles([]); setPostScope('global'); setPostCity('');
    } catch (e) {
      setFeedback(e?.response?.data?.error || 'Failed to post');
    } finally {
      setPostLoading(false);
    }
  }

  if (!isAdmin) {
    return (
      <div className="p-6">
        <div className="max-w-3xl mx-auto">
          <div className="p-6 rounded-xl border bg-white">
            <p className="text-sm text-gray-600">{t('management.noAccess')}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{t('management.dashboard')}</h1>
          <p className="text-gray-600">{t('management.dashboardSub')}</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-6">
          <div className="p-6 rounded-2xl border bg-white shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2"><Megaphone className="w-5 h-5 text-blue-600" /> {t('management.postAlert')}</h2>
            <form onSubmit={submitAlert} className="space-y-3">
              <Input label={t('management.title')} value={title} onChange={e=>setTitle(e.target.value)} placeholder="E.g., Flood Warning" required />
              <Textarea label={t('management.message')} rows={4} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Write a concise alert message..." required />
              <div className="grid grid-cols-3 gap-3">
                <label className="text-sm">
                  <span className="text-gray-700">{t('management.severity')}</span>
                  <select value={severity} onChange={e=>setSeverity(e.target.value)} className="mt-1 w-full border rounded-md px-3 py-2 text-sm">
                    <option value="info">{t('management.info')}</option>
                    <option value="medium">{t('management.medium')}</option>
                    <option value="high">{t('management.high')}</option>
                  </select>
                </label>
                <label className="text-sm">
                  <span className="text-gray-700">{t('management.scope')}</span>
                  <select value={scope} onChange={e=>setScope(e.target.value)} className="mt-1 w-full border rounded-md px-3 py-2 text-sm">
                    <option value="global">{t('management.global')}</option>
                    <option value="city">{t('management.city')}</option>
                  </select>
                </label>
                {scope === 'city' && (
                  <Input label={t('profile.city')} value={city} onChange={e=>setCity(e.target.value)} placeholder="City name" required />
                )}
              </div>
              <button type="submit" disabled={posting} className="px-4 py-2 rounded-md bg-blue-600 text-white text-sm disabled:opacity-60">{posting ? t('management.posting') : t('management.postAlertBtn')}</button>
              {feedback && (<div className="text-xs text-gray-600">{feedback}</div>)}
            </form>
          </div>

          <div className="p-6 rounded-2xl border bg-white shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2"><Globe2 className="w-5 h-5 text-green-600" /> {t('management.postUpdate')}</h2>
            <form onSubmit={submitCommunityPost} className="space-y-3">
              <Textarea label="Message" rows={5} value={postText} onChange={e=>setPostText(e.target.value)} placeholder="Share an update..." required />
              <div className="grid grid-cols-3 gap-3">
                <label className="text-sm">
                  <span className="text-gray-700">{t('management.scope')}</span>
                  <select value={postScope} onChange={e=>setPostScope(e.target.value)} className="mt-1 w-full border rounded-md px-3 py-2 text-sm">
                    <option value="global">{t('management.global')}</option>
                    <option value="city">{t('management.city')}</option>
                  </select>
                </label>
                {postScope === 'city' && (
                  <label className="text-sm">
                    <span className="text-gray-700">{t('profile.city')}</span>
                    <div className="flex items-center mt-1 rounded-md border">
                      <MapPin className="w-4 h-4 text-gray-400 ml-2" />
                      <input className="w-full px-3 py-2 text-sm rounded-md focus:outline-none" value={postCity} onChange={e=>setPostCity(e.target.value)} placeholder="City name" />
                    </div>
                  </label>
                )}
                <label className="text-sm col-span-3">
                  <span className="text-gray-700">{t('management.attachments')}</span>
                  <div className="mt-1 flex flex-wrap gap-2">
                    <label className="px-3 py-2 rounded-md bg-emerald-50 text-emerald-700 cursor-pointer inline-flex items-center gap-2 border border-emerald-200">
                      <ImageIcon className="w-4 h-4" /> Image/Video
                      <input type="file" multiple accept="image/*,video/*" className="hidden" onChange={(e)=> setPostFiles(Array.from(e.target.files || []))} />
                    </label>
                    {!!postFiles.length && postFiles.map((f, idx) => (
                      <span key={idx} className="px-2 py-1 rounded-full bg-gray-100 text-gray-700 text-xs border">{f.name}</span>
                    ))}
                  </div>
                </label>
              </div>
              <button type="submit" disabled={postLoading} className="px-4 py-2 rounded-md bg-green-600 text-white text-sm disabled:opacity-60">{postLoading ? t('management.publishing') : t('management.publishPost')}</button>
              {feedback && (<div className="text-xs text-gray-600">{feedback}</div>)}
            </form>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl border bg-white shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-blue-600" /> {t('management.recentAlerts')}
            </h2>
            <div className="space-y-3 max-h-[500px] overflow-y-auto">
              {loadingAlerts ? (
                <div className="text-sm text-gray-500 text-center py-4">{t('management.loading')}</div>
              ) : recentAlerts.length === 0 ? (
                <div className="text-sm text-gray-500 text-center py-4">{t('management.noAlertsYet')}</div>
              ) : (
                recentAlerts.map((alert) => (
                  <div key={alert._id} className="p-4 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 transition">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-semibold text-gray-900 text-sm flex-1">{alert.title}</h3>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          alert.severity === 'high' ? 'bg-red-100 text-red-700' :
                          alert.severity === 'medium' ? 'bg-orange-100 text-orange-700' :
                          'bg-blue-100 text-blue-700'
                        }`}>
                          {alert.severity}
                        </span>
                        <button
                          onClick={() => deleteAlert(alert._id)}
                          className="p-1.5 rounded hover:bg-red-100 text-red-600 transition"
                          title={t('management.deleteAlertConfirm')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-gray-600 mb-2 line-clamp-2">{alert.message}</p>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(alert.createdAt).toLocaleString()}</span>
                      <span className="px-2 py-0.5 rounded bg-gray-200">
                        {alert.scope === 'city' ? (alert.city || t('management.city')) : t('management.global')}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="p-6 rounded-2xl border bg-white shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Globe2 className="w-5 h-5 text-green-600" /> {t('management.recentPosts')}
            </h2>
            <div className="space-y-3 max-h-[500px] overflow-y-auto">
              {loadingPosts ? (
                <div className="text-sm text-gray-500 text-center py-4">{t('management.loading')}</div>
              ) : recentPosts.length === 0 ? (
                <div className="text-sm text-gray-500 text-center py-4">{t('management.noPostsYet')}</div>
              ) : (
                recentPosts.map((post) => (
                  <div key={post._id} className="p-4 rounded-lg border border-gray-200 bg-gray-800 text-white hover:bg-gray-700 transition">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <p className="text-sm text-gray-200 line-clamp-2 mb-2">{post.text}</p>
                        {post.media?.length > 0 && (
                          <div className="text-xs text-gray-400 mb-2">
                            {post.media.length} attachment{post.media.length > 1 ? 's' : ''}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 ml-2">
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-700 text-gray-300">
                          {post.scope === 'city' ? (post.targetCity || t('management.city')) : t('management.global')}
                        </span>
                        <button
                          onClick={() => deletePost(post._id)}
                          className="p-1.5 rounded hover:bg-red-600/20 text-red-400 transition"
                          title={t('management.deletePostConfirm')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(post.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


