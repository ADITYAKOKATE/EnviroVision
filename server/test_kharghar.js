const { getLocalNews } = require('./services/newsService');

async function testKharghar() {
    try {
        const city = 'Kharghar';
        console.log(`Fetching local news for ${city}...`);
        const news = await getLocalNews(city);
        console.log(`Found ${news.length} items`);
    } catch (error) {
        console.error('Error:', error);
    }
}

testKharghar();
