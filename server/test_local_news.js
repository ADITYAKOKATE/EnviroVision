const axios = require('axios');

async function testLocalNews() {
    try {
        console.log('Checking server health...');
        const health = await axios.get('http://localhost:5000/api/health');
        console.log('Health:', health.data);

        const city = 'Mumbai';
        console.log(`Testing local news for ${city}...`);
        const res = await axios.get(`http://localhost:5000/api/news/local?city=${city}`);
        console.log('Status:', res.status);
        console.log('Items found:', res.data.length);
        if (res.data.length > 0) {
            console.log('First item:', res.data[0]);
            const urgent = res.data.filter(n => n.isUrgent);
            console.log('Urgent items:', urgent.length);
            if (urgent.length > 0) {
                console.log('First urgent item:', urgent[0].title);
            }
        }
    } catch (e) {
        console.error('Error Message:', e.message);
        if (e.errors) console.error('Errors:', e.errors);
        if (e.response) {
            console.error('Response Status:', e.response.status);
            console.error('Response Data:', JSON.stringify(e.response.data, null, 2));
        }
    }
}

testLocalNews();
