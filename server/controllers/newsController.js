const newsService = require('../services/newsService');

const getNews = async (req, res) => {
    try {
        const category = req.query.category || 'trending';
        const validCategories = ['climate', 'hazards', 'trending'];

        if (!validCategories.includes(category)) {
            return res.status(400).json({ message: 'Invalid category' });
        }

        const news = await newsService.getNews(category);
        res.json(news);
    } catch (error) {
        console.error('Error in newsController:', error);
        res.status(500).json({ message: 'Failed to fetch news', error: error.message });
    }
};

const getLocalNews = async (req, res) => {
    try {
        const { city } = req.query;
        if (!city) return res.status(400).json({ message: 'City parameter is required' });

        const news = await newsService.getLocalNews(city);
        res.json(news);
    } catch (error) {
        console.error('Error in newsController local:', error);
        res.status(500).json({ message: 'Failed to fetch local news' });
    }
};

module.exports = {
    getNews,
    getLocalNews
};
