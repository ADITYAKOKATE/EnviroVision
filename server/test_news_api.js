const axios = require('axios');

async function testNewsApi() {
    try {
        console.log('Testing /api/news?category=climate...');
        const resClimate = await axios.get('http://localhost:5000/api/news?category=climate');
        console.log(`Climate News Status: ${resClimate.status}`);
        console.log(`Items found: ${resClimate.data.length}`);
        if (resClimate.data.length > 0) {
            console.log('First item title:', resClimate.data[0].title);
        }

        console.log('\nTesting /api/news?category=trending...');
        const resTrending = await axios.get('http://localhost:5000/api/news?category=trending');
        console.log(`Trending News Status: ${resTrending.status}`);
        console.log(`Items found: ${resTrending.data.length}`);

        console.log('\nTesting /api/news?category=invalid...');
        try {
            await axios.get('http://localhost:5000/api/news?category=invalid');
        } catch (e) {
            console.log(`Invalid category handled correctly: ${e.response?.status} ${e.response?.data?.message}`);
        }

    } catch (error) {
        console.error('Test failed:', error.message);
    }
}

testNewsApi();
