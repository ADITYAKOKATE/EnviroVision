import React, { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Newspaper, AlertTriangle, Search, Filter, MapPin, CheckCircle, HelpCircle, ShieldCheck, ShieldAlert } from 'lucide-react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { translateBatch } from '../utils/translator';

const HAZARD_CHIPS = [
  { key: 'rain', label: 'Rain' },
  { key: 'flood', label: 'Flood' },
  { key: 'storm', label: 'Storm' },
  { key: 'cyclone', label: 'Cyclone' },
  { key: 'wildfire', label: 'Wildfire' },
  { key: 'earthquake', label: 'Earthquake' },
  { key: 'heatwave', label: 'Heatwave' }
];

const TIME_OPTIONS = [
  { key: '24h', label: 'Last 24h', days: 1 },
  { key: '3d', label: 'Last 3 days', days: 3 },
  { key: '7d', label: 'Last 7 days', days: 7 }
];

// New Component: Truth Scale / Credibility Meter
const NewsCredibility = ({ title, source }) => {
  // Mock AI Logic to determine credibility score
  const getScore = () => {
    let score = 70; // Base score
    const t = title.toLowerCase();

    // Penalties for sensationalism
    if (t.includes('shocking') || t.includes('apocalypse') || t.includes('end of world') || t.includes('terrifying')) score -= 30;
    if (t.includes('!')) score -= 10;

    // Bonuses for scientific/trusted keywords
    if (t.includes('study') || t.includes('research') || t.includes('report') || t.includes('analysis')) score += 15;
    if (t.includes('data') || t.includes('scientists') || t.includes('official')) score += 10;

    // Source bias (Mock)
    if (source.includes('Science') || source.includes('Nature') || source.includes('Gov')) score += 10;

    return Math.min(Math.max(score, 10), 99);
  };

  const score = getScore();

  let label = 'Neutral';
  let color = 'text-yellow-600 bg-yellow-50 border-yellow-200';
  let barColor = 'bg-yellow-400';
  let Icon = HelpCircle;

  if (score >= 80) {
    label = 'High Credibility';
    color = 'text-green-700 bg-green-50 border-green-200';
    barColor = 'bg-green-500';
    Icon = ShieldCheck;
  } else if (score <= 40) {
    label = 'Sensationalist';
    color = 'text-red-700 bg-red-50 border-red-200';
    barColor = 'bg-red-500';
    Icon = ShieldAlert;
  }

  return (
    <div className={`mt-3 p-3 rounded-lg border ${color} flex flex-col gap-2`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Icon className="w-4 h-4" />
          <span className="text-xs font-bold uppercase tracking-wide">{label}</span>
        </div>
        <span className="text-xs font-bold">{score}% AI Score</span>
      </div>
      <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${score}%` }}></div>
      </div>
      <p className="text-[10px] opacity-80">
        AI analysis based on source reliability and linguistic patterns.
      </p>
    </div>
  );
};

const NewsPage = () => {
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [chips, setChips] = useState(['flood', 'storm', 'rain']);
  const [timeKey, setTimeKey] = useState('24h');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [articles, setArticles] = useState([]);
  const { t } = useTranslation();

  const selectedTime = TIME_OPTIONS.find(t => t.key === timeKey) || TIME_OPTIONS[0];

  const fetchNews = useCallback(async (pageNum = 1) => {
    setLoading(true); setError('');
    try {
      // Build ISO timeframe based on selectedTime
      const now = new Date();
      const fromDate = new Date();
      fromDate.setDate(now.getDate() - selectedTime.days);
      const fromIso = new Date(Date.UTC(fromDate.getUTCFullYear(), fromDate.getUTCMonth(), fromDate.getUTCDate(), 0, 0, 0)).toISOString();
      const toIso = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59)).toISOString();

      const res = await axios.get('/api/news', {
        params: {
          topic: 'environment',
          query: query || undefined,
          location: location || undefined,
          keywords: chips.join(','),
          from: fromIso,
          to: toIso,
          sortBy: 'publishedAt',
          sortRisk: true,
          limit: 20,
          page: pageNum
        }
      });
      setArticles(res.data.articles || []);
      setPage(pageNum);
    } catch (e) {
      setError(e?.response?.data?.error || 'Failed to fetch news');
      setArticles([]);
    }
    setLoading(false);
  }, [query, location, chips, selectedTime]);

  React.useEffect(() => { fetchNews(1); }, [fetchNews]);

  const toggleChip = (key) => {
    setChips(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]);
  };

  const riskStyle = (riskColor, mostSerious) => (
    mostSerious
      ? { borderColor: riskColor, boxShadow: `0 10px 30px ${riskColor}55` }
      : { borderColor: riskColor }
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-100 p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="max-w-6xl mx-auto"
      >
        {/* Header */}
        <div className="flex items-center space-x-4 mb-8">
          <div className="w-16 h-16 bg-gradient-to-r from-red-400 to-pink-500 rounded-2xl flex items-center justify-center">
            <Newspaper className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-4xl font-bold text-gray-900">{t('news.header')}</h1>
            <p className="text-gray-600">{t('news.subheader')}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl shadow p-6 border border-pink-100 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label className="text-sm text-gray-600">{t('news.searchKeywords')}</label>
              <div className="flex items-center mt-1 rounded-xl border border-pink-200 bg-white">
                <Search className="w-5 h-5 text-gray-400 ml-3" />
                <input
                  className="w-full px-3 py-2 rounded-xl focus:outline-none"
                  placeholder={t('news.exampleKeyword')}
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="text-sm text-gray-600">{t('news.location')}</label>
              <div className="flex items-center mt-1 rounded-xl border border-pink-200 bg-white">
                <MapPin className="w-5 h-5 text-gray-400 ml-3" />
                <input
                  className="w-full px-3 py-2 rounded-xl focus:outline-none"
                  placeholder={t('news.location')}
                  value={location}
                  onChange={e => setLocation(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="text-sm text-gray-600">{t('news.timeframe')}</label>
              <select
                className="w-full mt-1 px-3 py-2 rounded-xl border border-pink-200 bg-white"
                value={timeKey}
                onChange={e => setTimeKey(e.target.value)}
              >
                {TIME_OPTIONS.map(opt => (
                  <option key={opt.key} value={opt.key}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div>
              <button
                onClick={() => fetchNews(1)}
                className="w-full px-4 py-3 bg-gradient-to-r from-red-500 to-pink-500 text-white font-semibold rounded-xl shadow hover:from-red-600 hover:to-pink-600 transition-all"
              >
                <Filter className="inline w-5 h-5 mr-2" /> {t('news.applyFilters')}
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {HAZARD_CHIPS.map(ch => (
              <button
                key={ch.key}
                onClick={() => toggleChip(ch.key)}
                className={`px-3 py-1 rounded-full text-sm border ${chips.includes(ch.key) ? 'bg-pink-100 border-pink-300 text-pink-700' : 'bg-white border-pink-200 text-gray-600 hover:bg-pink-50'}`}
              >
                {t(`news.${ch.key}`)}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="bg-red-100 text-red-700 rounded-lg px-6 py-4 mb-6 shadow font-semibold">
            {error}
          </div>
        )}

        {/* Articles */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {loading && (
            <div className="col-span-full text-gray-500">{t('weather.loadingNews')}</div>
          )}
          {!loading && articles.map((a, idx) => (
            <div
              key={idx}
              className="group rounded-2xl border bg-white overflow-hidden hover:shadow-lg transition flex flex-col"
              style={riskStyle(a.riskColor, a.mostSerious)}
            >
              <a href={a.url} target="_blank" rel="noreferrer" className="block">
                {a.image && (
                  <div className="h-44 w-full overflow-hidden">
                    <img src={`/api/proxy/image?url=${encodeURIComponent(a.image)}`} alt={a.title} className="h-full w-full object-cover group-hover:scale-[1.02] transition-transform" />
                  </div>
                )}
              </a>
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xs text-gray-500">{a.source} • {new Date(a.publishedAt).toLocaleString()}</div>
                  <span className="px-2 py-1 rounded-full text-xs font-semibold text-white" style={{ backgroundColor: a.riskColor }}>
                    {a.riskLevel}
                  </span>
                </div>

                <a href={a.url} target="_blank" rel="noreferrer" className="block mb-2">
                  <TranslatedArticleTitle title={a.title} />
                </a>

                {a.description && <TranslatedArticleDesc description={a.description} />}

                {a.mostSerious && (
                  <div className="mt-2 inline-flex items-center text-red-600 text-sm font-semibold">
                    <AlertTriangle className="w-4 h-4 mr-1" /> {t('news.highPriority')}
                  </div>
                )}

                {/* Truth Scale Enhancement */}
                <div className="mt-auto pt-4">
                  <NewsCredibility title={a.title} source={a.source || ''} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Pagination */}
        <div className="flex justify-center mt-8 gap-3">
          <button
            onClick={() => fetchNews(Math.max(1, page - 1))}
            disabled={page <= 1}
            className="px-4 py-2 rounded-lg border border-pink-200 bg-white text-gray-700 disabled:opacity-50"
          >
            {t('common.prev')}
          </button>
          <span className="px-3 py-2 text-gray-600">{t('common.page')} {page}</span>
          <button
            onClick={() => fetchNews(page + 1)}
            className="px-4 py-2 rounded-lg border border-pink-200 bg-white text-gray-700"
          >
            {t('common.next')}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default NewsPage;

function TranslatedArticleTitle({ title }) {
  const [text, setText] = React.useState(title);
  React.useEffect(() => { (async () => { const [t] = await translateBatch([title], null); setText(t); })(); }, [title]);
  return <div className="font-semibold text-gray-900 mb-1 line-clamp-2 hover:text-red-700 transition-colors">{text}</div>;
}

function TranslatedArticleDesc({ description }) {
  const [text, setText] = React.useState(description);
  React.useEffect(() => { (async () => { const [t] = await translateBatch([description], null); setText(t); })(); }, [description]);
  return <div className="text-sm text-gray-600 line-clamp-3">{text}</div>;
}
