const axios = require('axios');

async function testClimateUrgency() {
    try {
        console.log('Testing climate news urgency...');
        const res = await axios.get('http://localhost:5000/api/news?category=climate');
        console.log('Items found:', res.data.length);

        if (res.data.length > 0) {
            const urgentItems = res.data.filter(n => n.isUrgent);
            console.log('Urgent climate items count:', urgentItems.length);

            if (urgentItems.length > 0) {
                console.log('Top urgent climate item:', urgentItems[0].title);
            } else {
                console.log('No urgent climate items found. Checking top normal items for keywords...');
                res.data.slice(0, 3).forEach(item => console.log('Title:', item.title));
            }
        }
    } catch (e) {
        console.error('Error:', e.message);
    }
}

testClimateUrgency();
