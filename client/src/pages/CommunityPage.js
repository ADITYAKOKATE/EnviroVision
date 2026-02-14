import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Users, Heart, Share2, Paperclip, CheckCircle, Shield, Newspaper, Flame } from 'lucide-react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { AuthContext } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';

function classNames(...arr) { return arr.filter(Boolean).join(' '); }

const TabButton = ({ active, onClick, children }) => (
  <button
    onClick={onClick}
    className={classNames(
      'px-4 py-2 rounded-full text-sm font-semibold',
      active ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
    )}
  >
    {children}
  </button>
);



const PostComposer = ({ onPosted }) => {
  const [text, setText] = React.useState('');
  const [imageUrl, setImageUrl] = React.useState('');
  const { token } = React.useContext(AuthContext);
  const { t } = useTranslation();
  const [submitting, setSubmitting] = React.useState(false);

  async function submit() {
    if (!text && !imageUrl) return;
    setSubmitting(true);
    try {
      const media = imageUrl ? [{ url: imageUrl, type: 'image' }] : [];
      const res = await axios.post('/api/community/posts', { text, media }, { headers: { Authorization: `Bearer ${token}` } });
      onPosted(res.data.post);
      setText(''); setImageUrl('');
    } finally { setSubmitting(false); }
  }

  return (
    <div className="bg-white rounded-2xl shadow p-4 mb-4">
      <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={t('community.sharePlaceholder')}
        className="w-full border rounded-lg p-3 focus:outline-none focus:ring focus:ring-emerald-300" rows={3} />
      <div className="flex items-center gap-3 mt-3">
        <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder={t('community.optionalImageUrl')} className="flex-1 border rounded-lg p-2" />
        <button onClick={submit} disabled={submitting} className="px-4 py-2 rounded-lg bg-emerald-600 text-white disabled:opacity-60">{t('community.post')}</button>
      </div>
    </div>
  );
};

const PostItem = ({ post, onLike }) => {
  const { user, token } = React.useContext(AuthContext);
  const { t } = useTranslation();
  const isAdmin = post.author?.role === 'admin';
  const isVerified = post.verificationStatus === 'verified' || isAdmin;
  const liked = (post.likes || []).includes(user?.id);

  async function toggleLike() {
    if (!token) return;
    const url = liked ? `/api/community/posts/${post._id}/unlike` : `/api/community/posts/${post._id}/like`;
    const res = await axios.post(url, {}, { headers: { Authorization: `Bearer ${token}` } });
    onLike(res.data.post);
  }

  return (
    <div className={classNames(
      'rounded-2xl shadow p-4 border transition-all',
      isAdmin ? 'bg-gradient-to-r from-gray-900 to-gray-800 text-white border-gray-700' : 'bg-white border-transparent hover:border-emerald-200'
    )}>
      <div className="flex items-center gap-3 mb-2">
        <div className={classNames(
          'w-10 h-10 rounded-full flex items-center justify-center font-bold relative',
          isAdmin ? 'bg-gray-700 text-gray-200' : 'bg-emerald-100 text-emerald-700'
        )}>
          {post.author?.name?.slice(0, 1) || 'U'}
          {isVerified && (
            <div className="absolute -bottom-1 -right-1 bg-blue-500 text-white rounded-full p-0.5 border-2 border-white" title="Verified Source">
              <CheckCircle size={10} strokeWidth={3} />
            </div>
          )}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className={classNames('font-semibold', isAdmin ? 'text-white' : 'text-gray-900')}>
              {post.author?.name}
            </span>
            {isAdmin && <span className="text-[10px] uppercase font-bold px-2 py-0.5 bg-gray-700 rounded-full tracking-wider">Official</span>}
            {isVerified && !isAdmin && <span className="text-[10px] uppercase font-bold px-2 py-0.5 bg-blue-100 text-blue-600 rounded-full tracking-wider">Verified</span>}
          </div>
          <div className={classNames('text-xs', isAdmin ? 'text-gray-400' : 'text-gray-500')}>
            {post.author?.location?.city || 'Unknown'} • {new Date(post.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>
      </div>
      <div className={classNames('whitespace-pre-wrap mb-3 text-sm leading-relaxed', isAdmin ? 'text-gray-300' : 'text-gray-800')}>{post.text}</div>
      {!!post.media?.length && post.media[0].type === 'image' && (
        <div className="relative group">
          <img alt="post" className="rounded-xl w-full object-cover max-h-80 mb-3" src={post.media[0].url} />
          {post.media[0].verified && (
            <div className="absolute top-2 right-2 bg-black/60 backdrop-blur text-white text-xs px-2 py-1 rounded flex items-center gap-1">
              <Shield size={12} className="text-green-400" /> Authenticated Media
            </div>
          )}
        </div>
      )}
      <div className={classNames('flex items-center gap-4 text-sm font-medium', isAdmin ? 'text-gray-400' : 'text-gray-500')}>
        <button onClick={toggleLike} className={classNames('flex items-center gap-1.5 transition-colors', liked ? 'text-red-500' : 'hover:text-red-500')}>
          <Heart className={classNames("w-4 h-4", liked && "fill-current")} /> {post.likes?.length || 0}
        </button>
        <div className="flex items-center gap-1.5 hover:text-blue-500 transition-colors cursor-pointer">
          <Share2 className="w-4 h-4" /> {post.commentsCount || 0}
        </div>
      </div>
    </div>
  );
};

const Feed = () => {
  const [scope, setScope] = React.useState('global');
  const [city, setCity] = React.useState('');
  const [posts, setPosts] = React.useState([]);
  const { user } = React.useContext(AuthContext);
  const { t } = useTranslation();

  React.useEffect(() => { setCity(user?.location?.city || ''); }, [user]);

  const load = React.useCallback(async () => {
    const params = new URLSearchParams();
    params.set('scope', scope);
    if (scope === 'city') {
      if (!city) {
        setPosts([]);
        return;
      }
      params.set('city', city);
    }
    try {
      const res = await axios.get(`/api/community/posts?${params.toString()}`);
      setPosts(res.data.posts || []);
    } catch (e) {
      console.error('Failed to load posts', e);
    }
  }, [scope, city]);

  React.useEffect(() => { load(); }, [load]);

  function onPosted(p) { setPosts((prev) => [p, ...prev]); }
  function onLike(updated) { setPosts((prev) => prev.map(p => p._id === updated._id ? updated : p)); }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex gap-2">
          <TabButton active={scope === 'global'} onClick={() => setScope('global')}>{t('community.global')}</TabButton>
          <TabButton active={scope === 'city'} onClick={() => setScope('city')}>{t('community.city')}</TabButton>
        </div>
        {scope === 'city' && (
          <input value={city} onChange={(e) => setCity(e.target.value)} placeholder={t('community.enterCity')} className="border rounded-full px-3 py-1 text-sm" />
        )}
      </div>
      {user?.role === 'org' && (
        <PostComposer onPosted={onPosted} />
      )}
      <div className="space-y-4">
        {posts.map(p => (<PostItem key={p._id} post={p} onLike={onLike} />))}
      </div>
    </div>
  );
};

const NewsBanner = ({ news, type = 'global' }) => {
  const [currentIndex, setCurrentIndex] = React.useState(0);

  // Auto-cycle news
  React.useEffect(() => {
    if (!news || news.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex(prev => (prev + 1) % Math.min(news.length, 5));
    }, 5000); // 5 seconds per item
    return () => clearInterval(interval);
  }, [news]);

  if (!news || news.length === 0) return null;

  // Ensure we only look at top 5
  const topNews = news.slice(0, 5);
  const item = topNews[currentIndex];
  const isUrgent = item.isUrgent;
  const prefix = type === 'global' ? 'GLOBAL' : 'LOCAL';

  return (
    <div className={`${isUrgent ? 'bg-red-50 border-red-100' : 'bg-blue-50 border-blue-100'} border-b p-3 flex items-start gap-3 animate-in fade-in duration-500`}>
      <div className={`${isUrgent ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'} p-1.5 rounded-full shrink-0`}>
        {isUrgent ? <Flame size={16} /> : <Newspaper size={16} />}
      </div>
      <div className="flex-1">
        <h4 className={`${isUrgent ? 'text-red-800' : 'text-blue-800'} text-sm font-bold flex items-center gap-2`}>
          {isUrgent ? `${prefix} ALERT:` : `${prefix} UPDATE:`} {item.title}
        </h4>
        <div className="flex items-center justify-between mt-1">
          <div className="flex items-center gap-2">
            <span className={`${isUrgent ? 'text-red-600' : 'text-blue-600'} text-xs font-medium`}>
              {item.source} • {new Date(item.pubDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
            <a href={item.link} target="_blank" rel="noopener noreferrer" className={`${isUrgent ? 'text-red-700' : 'text-blue-700'} text-xs font-bold hover:underline`}>
              Read More
            </a>
          </div>
          {/* Dots */}
          {topNews.length > 1 && (
            <div className="flex gap-1">
              {topNews.map((_, idx) => (
                <div
                  key={idx}
                  className={`w-1.5 h-1.5 rounded-full transition-colors ${idx === currentIndex ? (isUrgent ? 'bg-red-600' : 'bg-blue-600') : (isUrgent ? 'bg-red-200' : 'bg-blue-200')}`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const ChatPanel = ({ roomType }) => {
  const { token, user } = React.useContext(AuthContext);
  const { t } = useTranslation();
  const [socket, setSocket] = React.useState(null);
  const [messages, setMessages] = React.useState([]);
  const [text, setText] = React.useState('');
  const [files, setFiles] = React.useState([]);
  const [showEmoji, setShowEmoji] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const serverBase = React.useMemo(() => process.env.REACT_APP_SERVER_URL || 'http://localhost:5000', []);

  React.useEffect(() => {
    const s = io(serverBase, { auth: { token }, transports: ['websocket'] });
    setSocket(s);

    // Listen for history and new messages
    s.on('chat:history', ({ roomType: rt, roomKey: rk, messages: m }) => {
      // If Global
      if (roomType === 'global' && rt === 'global') {
        setMessages(m);
      }
      // If Regional
      else if (roomType === 'region' && rt === 'region') {
        setMessages(m);
      }
    });

    s.on('chat:new', (msg) => {
      if (roomType === 'global' && msg.roomType === 'global') {
        setMessages((prev) => [...prev, msg]);
      } else if (roomType === 'region' && msg.roomType === 'region') {
        // Verify region match if needed, but room joining handles this
        setMessages((prev) => [...prev, msg]);
      }
    });

    return () => { s.disconnect(); };
  }, [roomType, token, serverBase]);

  // News Fetching (Local or Global)
  const [chatNews, setChatNews] = React.useState([]);

  React.useEffect(() => {
    if (roomType === 'region') {
      const city = user?.location?.city;
      if (city) {
        axios.get(`/api/news/local?city=${city}`).then(res => {
          setChatNews(res.data);
        }).catch(err => console.error(err));
      }
    } else if (roomType === 'global') {
      // Fetch global hazards AND climate news
      Promise.all([
        axios.get(`/api/news?category=hazards`),
        axios.get(`/api/news?category=climate`)
      ]).then(([hazardsRes, climateRes]) => {
        const allNews = [...hazardsRes.data, ...climateRes.data];
        // Sort by urgency then date
        const sorted = allNews.sort((a, b) => {
          if (b.isUrgent !== a.isUrgent) return (b.isUrgent ? 1 : 0) - (a.isUrgent ? 1 : 0);
          return new Date(b.pubDate) - new Date(a.pubDate);
        });
        setChatNews(sorted);
      }).catch(err => console.error(err));
    } else {
      setChatNews([]);
    }
  }, [roomType, user]);



  async function send() {
    if (!socket) return;
    const trimmed = text.trim();
    let media = [];
    try {
      if (files.length > 0) {
        setUploading(true);
        const form = new FormData();
        files.forEach((f) => form.append('files', f));
        const res = await axios.post(`${serverBase}/api/uploads/chat`, form, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        media = res.data?.media || [];
      }
      if (!trimmed && media.length === 0) return;
      socket.emit('chat:send', { roomType, text: trimmed, media });
      setText('');
      setFiles([]);
      setShowEmoji(false);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="bg-white rounded-2xl shadow flex flex-col h-[70vh] overflow-hidden">
      <NewsBanner news={chatNews} type={roomType === 'global' ? 'global' : 'local'} />
      <div className="flex-1 overflow-y-auto space-y-3 p-4 pr-2">
        {messages.map(m => (
          <div key={m._id || Math.random()} className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold">
              {(m.authorSnapshot?.name || 'G').slice(0, 1)}
            </div>
            <div className={classNames('bg-emerald-50 rounded-xl px-3 py-2', m.type === 'alert' && m.alertPayload?.Level.includes('SEVERE') ? 'bg-red-50 border border-red-200' : (m.type === 'alert' ? 'bg-orange-50 border border-orange-200' : ''))}>
              <div className={classNames('text-xs font-semibold', m.type === 'alert' && m.alertPayload?.Level.includes('SEVERE') ? 'text-red-700' : (m.type === 'alert' ? 'text-orange-700' : 'text-emerald-700'))}>
                {m.authorSnapshot?.name || 'Guest'} • {m.authorSnapshot?.location?.city || user?.location?.city || 'Unknown'}
                {m.type === 'alert' && (
                  <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] font-black uppercase bg-white/50 tracking-wider">
                    {m.alertPayload?.Level || 'ALERT'}
                  </span>
                )}
              </div>
              {m.text && (
                <div className={classNames('whitespace-pre-wrap', m.type === 'alert' ? 'mt-1 font-medium text-gray-900' : 'text-gray-800')}>
                  {m.text}
                </div>
              )}
              {!!m.media?.length && (
                <div className="mt-2 space-y-2">
                  {m.media.map((med, idx) => {
                    const src = /^https?:\/\//i.test(med.url) ? med.url : `${serverBase}${med.url}`;
                    return (
                      <div key={idx}>
                        {med.type === 'image' ? (
                          <img alt="attachment" className="rounded-lg max-h-64" src={src} />
                        ) : (
                          <video className="rounded-lg max-h-64" src={src} controls />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="text-[10px] text-gray-500 mt-1">{new Date(m.createdAt).toLocaleTimeString()}</div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3">
        {showEmoji && (
          <div className="bg-white border rounded-xl p-2 mb-2 max-w-sm">
            <div className="flex flex-wrap gap-2 text-xl">
              {['😀', '😂', '😍', '😎', '🤔', '🙌', '🔥', '🌟', '👍', '🙏', '🎉', '🌍', '🌧️', '🌿', '💡'].map(e => (
                <button key={e} className="px-2" onClick={() => setText(prev => prev + e)}>{e}</button>
              ))}
            </div>
          </div>
        )}
        <div className="flex items-center gap-2">
          <button onClick={() => setShowEmoji(v => !v)} className="px-3 py-2 rounded-full bg-emerald-100 text-emerald-700">😊</button>
          <label className="px-3 py-2 rounded-full bg-emerald-100 text-emerald-700 cursor-pointer flex items-center gap-1">
            <Paperclip className="w-4 h-4" />
            <span className="text-sm">{t('community.attach')}</span>
            <input type="file" accept="image/*,video/*" multiple className="hidden" onChange={(e) => setFiles(Array.from(e.target.files || []))} />
          </label>
          <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder={roomType === 'global' ? t('community.messageEveryone') : t('community.messageCity')}
            className="flex-1 border rounded-full px-4 py-2" />
          <button onClick={send} disabled={uploading} className="px-4 py-2 rounded-full bg-emerald-600 text-white disabled:opacity-60">{uploading ? t('community.sending') : t('community.send')}</button>
        </div>
        {!!files.length && (
          <div className="mt-2 flex flex-wrap gap-2 text-xs text-gray-600">
            {files.map((f, idx) => (
              <div key={idx} className="px-2 py-1 bg-emerald-50 rounded-full border border-emerald-200">
                {f.name}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const CommunityPage = () => {
  const [tab, setTab] = useState('feed');

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="max-w-4xl mx-auto" // Centered and limited width
      >
        {/* Header */}
        <div className="bg-white rounded-3xl shadow-xl p-6 mb-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-gradient-to-r from-green-400 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <Users className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Community</h1>
                <p className="text-gray-600">Posts, global chat, and local groups</p>
              </div>
            </div>
            <div className="flex gap-2 bg-emerald-50/50 p-1.5 rounded-full border border-emerald-100">
              <TabButton active={tab === 'feed'} onClick={() => setTab('feed')}>Feed</TabButton>
              <TabButton active={tab === 'global'} onClick={() => setTab('global')}>Global Chat</TabButton>
              <TabButton active={tab === 'local'} onClick={() => setTab('local')}>Local Chat</TabButton>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="space-y-6">
          {tab === 'feed' && <Feed />}
          {tab === 'global' && <ChatPanel roomType="global" />}
          {tab === 'local' && <ChatPanel roomType="region" />}
        </div>

      </motion.div>
    </div>
  );
};

export default CommunityPage;
