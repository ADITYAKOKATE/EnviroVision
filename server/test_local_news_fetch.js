const { getLocalNews } = require('./services/newsService');

async function testLocalNews() {
    try {
        const city = 'Mumbai';
        console.log(`Fetching local news for ${city}...`);
        const news = await getLocalNews(city);
        console.log(`Found ${news.length} items`);
        if (news.length > 0) {
            console.log('Sample item:', news[0]);
        } else {
            console.log('No news found. Check the query or internet connection.');
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

testLocalNews();
