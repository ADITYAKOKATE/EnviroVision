const Parser = require('rss-parser');
const axios = require('axios');
const parser = new Parser({
    customFields: {
        item: [
            ['geo:lat', 'lat'],
            ['geo:long', 'long'],
            ['georss:point', 'georssPoint'],
            ['gdacs:eventtype', 'eventtype'],
            ['gdacs:alertlevel', 'alertlevel']
        ]
    }
});

// Cache object to store fetched news
let newsCache = {
    climate: { data: [], timestamp: 0 },
    hazards: { data: [], timestamp: 0 },
    trending: { data: [], timestamp: 0 },
};

const CACHE_DURATION = 15 * 60 * 1000; // 15 minutes

const FEEDS = {
    climate: [
        'https://news.google.com/rss/search?q=climate+change+when:7d&hl=en-IN&gl=IN&ceid=IN:en',
        'https://www.sciencedaily.com/rss/earth_climate/climate.xml'
    ],
    hazards: [
        'https://news.google.com/rss/search?q=(natural+disasters+OR+flood+OR+earthquake+OR+tsunami)+when:7d&hl=en-IN&gl=IN&ceid=IN:en',
        'https://gdacs.org/xml/rss.xml'
    ],
    trending: [
        'https://news.google.com/rss/search?q=environment+news+india+when:7d&hl=en-IN&gl=IN&ceid=IN:en'
    ]
};

const getLocalNews = async (city) => {
    if (!city) return [];

    const cacheKey = `local_${city.toLowerCase()}`;
    const now = Date.now();

    if (newsCache[cacheKey] && (now - newsCache[cacheKey].timestamp < CACHE_DURATION)) {
        console.log(`Serving local news for ${city} from cache`);
        return newsCache[cacheKey].data;
    }

    console.log(`Fetching local news for ${city}`);

    // Helper to fetch
    const fetchFromGoogle = async (query) => {
        const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-IN&gl=IN&ceid=IN:en`;
        try {
            const { data } = await axios.get(url, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
                    'Accept': 'application/rss+xml, application/xml, text/xml, */*'
                }
            });
            const feed = await parser.parseString(data);
            return feed.items || [];
        } catch (e) {
            console.error(`Feed fetch failed for ${query}:`, e.message);
            return [];
        }
    };

    // 1. Try specific city with strict hazard filters
    // Removed generic terms like 'weather', 'rain', 'environment'
    let items = await fetchFromGoogle(`${city} (flood OR earthquake OR storm OR cyclone OR wildfire OR heatwave OR "severe weather" OR "red alert" OR "orange alert") when:14d`);

    // 2. If empty, try broader city hazard search
    if (items.length === 0) {
        console.log(`No specific hazard news for ${city}, trying broader search...`);
        items = await fetchFromGoogle(`${city} (disaster OR hazard OR alert) when:7d`);
    }

    // 3. If still empty, try State/Region strict hazard search
    if (items.length === 0) {
        console.log(`No hazard news for ${city}, falling back to regional/national...`);
        items = await fetchFromGoogle(`Maharashtra (flood OR earthquake OR storm OR heatwave OR "severe weather" OR disaster) when:7d`); // Fallback 1
        if (items.length === 0) {
            items = await fetchFromGoogle(`India (flood OR earthquake OR storm OR cyclone OR heatwave OR disaster) when:3d`); // Fallback 2
        }
    }

    const formatted = items.map(item => {
        const content = (item.contentSnippet || item.content || item.title).toLowerCase();
        // Expanded keywords for better urgency detection
        const urgentKeywords = [
            'alert', 'warning', 'danger', 'evacuate', 'flood', 'storm', 'heavy rain', 'severe', 'critical',
            'earthquake', 'tsunami', 'wildfire', 'cyclone', 'tornado', 'hurricane', 'heatwave', 'drought',
            'red alert', 'orange alert', 'death', 'killed', 'injured', 'casualty', 'emergency'
        ];
        let urgencyScore = 0;
        urgentKeywords.forEach(word => { if (content.includes(word)) urgencyScore += 1; });

        return {
            title: item.title,
            link: item.link,
            pubDate: item.pubDate,
            source: item.source || 'Local News',
            isoDate: item.isoDate ? new Date(item.isoDate) : new Date(item.pubDate),
            isUrgent: urgencyScore >= 1
        };
    })
        // STRICT FILTER: Only return urgent items
        .filter(item => item.isUrgent)
        .sort((a, b) => {
            if (b.isUrgent !== a.isUrgent) return (b.isUrgent ? 1 : 0) - (a.isUrgent ? 1 : 0);
            return b.isoDate - a.isoDate;
        })
        .slice(0, 15);

    newsCache[cacheKey] = {
        data: formatted,
        timestamp: now
    };

    return formatted;
};

const getNews = async (category) => {
    const now = Date.now();

    // Check cache first
    if (newsCache[category] && (now - newsCache[category].timestamp < CACHE_DURATION)) {
        console.log(`Serving ${category} news from cache`);
        return newsCache[category].data;
    }

    console.log(`Fetching ${category} news from RSS feeds`);
    // const axios = require('axios'); // Moved to top level

    const feedUrls = FEEDS[category] || FEEDS.trending;
    let allItems = [];

    try {
        const promises = feedUrls.map(async (url) => {
            try {
                // Use axios for better header control (avoids 406 errors)
                const { data } = await axios.get(url, {
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
                        'Accept': 'application/rss+xml, application/xml, text/xml, */*'
                    }
                });
                return parser.parseString(data);
            } catch (e) {
                console.error(`Error fetching feed ${url}:`, e.message);
                return { items: [] };
            }
        });

        const results = await Promise.all(promises);

        results.forEach(feed => {
            if (feed.items) {
                allItems = [...allItems, ...feed.items];
            }
        });

        // Format and sort by date
        const formattedNews = allItems.map(item => {
            const content = (item.contentSnippet || item.content || item.title).toLowerCase();
            const urgentKeywords = [
                'alert', 'warning', 'danger', 'evacuate', 'flood', 'storm', 'heavy rain', 'severe', 'critical',
                'earthquake', 'tsunami', 'wildfire', 'cyclone', 'tornado', 'hurricane',
                // Climate urgency
                'drought', 'heatwave', 'extreme heat', 'glacier melt', 'sea level rise', 'climate crisis', 'record high'
            ];
            let urgencyScore = 0;

            urgentKeywords.forEach(word => {
                if (content.includes(word)) urgencyScore += 1;
            });

            // Parse GeoRSS point if available (format: "lat lon")
            let lat = item.lat ? parseFloat(item.lat) : null;
            let lon = item.long ? parseFloat(item.long) : null;

            if (!lat && !lon && item.georssPoint) {
                const parts = item.georssPoint.split(' ');
                if (parts.length === 2) {
                    lat = parseFloat(parts[0]);
                    lon = parseFloat(parts[1]);
                }
            }

            // Map GDACS event types (EQ, TC, FL, VO, DR)
            let eventType = item.eventtype;
            if (eventType === 'EQ') eventType = 'Earthquake';
            else if (eventType === 'TC') eventType = 'Tropical Cyclone';
            else if (eventType === 'FL') eventType = 'Flood';
            else if (eventType === 'VO') eventType = 'Volcano';
            else if (eventType === 'DR') eventType = 'Drought';
            else if (eventType === 'WF') eventType = 'Wildfire';

            return {
                title: item.title,
                link: item.link,
                pubDate: item.pubDate,
                content: item.contentSnippet || item.content,
                source: item.source || 'News Source',
                isoDate: item.isoDate ? new Date(item.isoDate) : new Date(item.pubDate),
                // Geo fields
                lat,
                lon,
                country: item.country,
                alertLevel: item.alertlevel,
                eventType: eventType,
                isUrgent: urgencyScore >= 1 || (item.alertlevel && item.alertlevel !== 'Green')
            };
        })
            .sort((a, b) => {
                // Sort by urgency score first (descending), then by date (descending)
                if (b.isUrgent !== a.isUrgent) return (b.isUrgent ? 1 : 0) - (a.isUrgent ? 1 : 0);
                return b.isoDate - a.isoDate;
            })
            .slice(0, 100); // Increased limit for map data

        // Update cache
        newsCache[category] = {
            data: formattedNews,
            timestamp: now
        };

        return formattedNews;
    } catch (error) {
        console.error('Error in NewsService:', error);
        throw error;
    }
};

module.exports = {
    getNews,
    getLocalNews
};
