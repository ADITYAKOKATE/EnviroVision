const express = require('express');
const axios = require('axios');
const router = express.Router();

// Keyword scoring for environmental risk
const RISK_WEIGHTS = [
  { re: /(red\s*alert|evacuat|state of emergency|emergency)/i, score: 5 },
  { re: /(fatalit|deaths|casualties)/i, score: 5 },
  { re: /(cyclone|hurricane|typhoon)/i, score: 4 },
  { re: /(earthquake|quake|tremor)/i, score: 4 },
  { re: /(landslide|mudslide)/i, score: 4 },
  { re: /(flood|flash\s*flood|inundation)/i, score: 4 },
  { re: /(storm|severe\s*storm|thunderstorm)/i, score: 3 },
  { re: /(wildfire|bushfire|forest\s*fire)/i, score: 3 },
  { re: /(hail|tornado|twister)/i, score: 3 },
  { re: /(rainfall|heavy\s*rain|downpour|monsoon)/i, score: 2 },
  { re: /(heatwave|heat\s*wave|extreme\s*heat)/i, score: 2 },
  { re: /(air\s*quality|air\s*pollution|smog|AQI)/i, score: 2 },
  { re: /(wind\s*gust|strong\s*wind)/i, score: 2 },
  { re: /(warning|watch|advisory)/i, score: 1 }
];

function computeRisk(article) {
  const text = `${article.title || ''} ${article.description || ''}`;
  let score = 0;
  for (const { re, score: s } of RISK_WEIGHTS) {
    if (re.test(text)) score += s;
  }
  let level = 'Low';
  let color = '#22c55e';
  if (score >= 9) { level = 'Severe'; color = '#ef4444'; }
  else if (score >= 6) { level = 'High'; color = '#f97316'; }
  else if (score >= 3) { level = 'Moderate'; color = '#eab308'; }
  return { riskScore: score, riskLevel: level, riskColor: color };
}

function computeLocationScore(article, location) {
  if (!location) return 0;
  const text = `${article.title || ''} ${article.description || ''} ${article.source || ''}`.toLowerCase();
  const tokens = String(location).toLowerCase().split(/[\s,]+/).filter(t => t.length >= 3);
  if (!tokens.length) return 0;
  let score = 0;
  for (const t of tokens) {
    if (text.includes(t)) score += 2;
  }
  if (text.includes(String(location).toLowerCase())) score += 2;
  return score;
}

// GET /api/news?query=&location=&limit=&topic=air|weather|environment&keywords=&from=&to=&sortBy=&language=&sortRisk=true&page=
router.get('/', async (req, res) => {
  const {
    query = '',
    location = '',
    limit = 20,
    topic = 'environment',
    keywords = '',
    from = '',
    to = '',
    sortBy: sortByParam = '',
    language = 'en',
    sortRisk = 'false',
    page = '1'
  } = req.query;

  const key = process.env.NEWS_API_KEY;
  if (!key) return res.status(500).json({ error: 'Missing NEWS_API_KEY. Set it in server/.env' });

  let focusTerms = [];
  if (topic === 'weather') {
    focusTerms = ['weather', 'forecast', 'storm', 'rain', 'rainfall', 'thunderstorm', 'monsoon'];
  } else if (topic === 'air') {
    focusTerms = ['air quality', 'air pollution', 'AQI', 'smog'];
  } else {
    focusTerms = ['environment', 'disaster', 'hazard', 'flood', 'storm', 'cyclone', 'hurricane', 'earthquake', 'landslide', 'wildfire', 'heatwave', 'drought'];
  }

  const extra = (Array.isArray(keywords) ? keywords : String(keywords))
    .split(/[,+]/)
    .map(s => s.trim())
    .filter(Boolean);

  const baseTerms = [String(query).trim(), String(location).trim(), ...focusTerms, ...extra]
    .filter(Boolean);
  const terms = (baseTerms.join(' ') || focusTerms.join(' ')).trim();

  const effectiveSortBy = sortByParam || ((query || location) ? 'relevancy' : 'publishedAt');

  async function fetchPage(params) {
    const resp = await axios.get('https://newsapi.org/v2/everything', { params });
    return (resp.data.articles || []).map(a => {
      const base = {
        source: a.source?.name,
        author: a.author,
        title: a.title,
        description: a.description,
        url: a.url,
        image: a.urlToImage,
        publishedAt: a.publishedAt
      };
      const risk = computeRisk(base);
      const locScore = computeLocationScore(base, location);
      return { ...base, ...risk, locationScore: locScore };
    });
  }

  try {
    const desired = Math.min(Math.max(Number(limit) || 20, 1), 200);
    const startPage = Math.max(Number(page) || 1, 1);
    const pageSize = Math.min(desired, 100);

    let collected = [];
    let currentPage = startPage;
    const maxPages = Math.ceil(desired / pageSize);

    while (collected.length < desired && (currentPage - startPage) < maxPages) {
      const params = {
        q: terms,
        searchIn: 'title,description',
        sortBy: effectiveSortBy,
        language,
        from: from || undefined,
        to: to || undefined,
        pageSize,
        page: currentPage,
        apiKey: key
      };
      const pageArticles = await fetchPage(params);
      if (!pageArticles.length) break;
      collected = collected.concat(pageArticles);
      currentPage += 1;
    }

    if (!collected.length) {
      const orTerms = ['environment', 'flood', 'storm', 'cyclone', 'earthquake', 'wildfire', 'landslide'].concat(extra);
      const orQuery = orTerms.join(' OR ');
      const fallbackParams = {
        q: orQuery,
        searchIn: 'title,description',
        sortBy: 'publishedAt',
        language,
        pageSize,
        page: startPage,
        apiKey: key
      };
      collected = await fetchPage(fallbackParams);
    }

    collected = collected.slice(0, desired);

    // STRICT LOCATION FILTERING: If location is specified, only show articles mentioning it
    if (location && location.trim()) {
      collected = collected.filter(a => a.locationScore > 0);

      // If too few results after filtering, relax to nearby regions
      if (collected.length < 3) {
        // Try to find articles from the same country/state
        const locationLower = location.toLowerCase();
        const isIndia = locationLower.includes('india') || locationLower.includes('mumbai') ||
          locationLower.includes('delhi') || locationLower.includes('bangalore');

        if (isIndia && collected.length === 0) {
          // Fallback: show India-wide environmental news
          collected = collected.filter(a => {
            const text = `${a.title} ${a.description}`.toLowerCase();
            return text.includes('india') || text.includes('indian');
          });
        }
      }
    }

    collected = collected.sort((a, b) => {
      if (b.locationScore !== a.locationScore) return b.locationScore - a.locationScore;
      if (b.riskScore !== a.riskScore) return b.riskScore - a.riskScore;
      return new Date(b.publishedAt) - new Date(a.publishedAt);
    });

    collected.slice(0, 3).forEach(a => a.mostSerious = true);

    res.json({ articles: collected });
  } catch (error) {
    res.status(error.response?.status || 500).json({
      error: error.response?.data?.message || error.message || 'Failed to fetch news'
    });
  }
});

module.exports = router;
