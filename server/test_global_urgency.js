const axios = require('axios');

async function testGlobalUrgency() {
    try {
        console.log('Testing global news (hazards) urgency...');
        const res = await axios.get('http://localhost:5000/api/news?category=hazards');
        console.log('Items found:', res.data.length);

        if (res.data.length > 0) {
            const urgentItems = res.data.filter(n => n.isUrgent);
            console.log('Urgent items count:', urgentItems.length);

            console.log('Top 3 items:');
            res.data.slice(0, 3).forEach((item, i) => {
                console.log(`${i + 1}. [${item.isUrgent ? 'URGENT' : 'NORMAL'}] ${item.title}`);
            });

            // Verify sort order
            const isSorted = res.data.every((item, i, arr) => {
                if (i === 0) return true;
                const prev = arr[i - 1];
                // Check urgency sort
                if (prev.isUrgent && !item.isUrgent) return true;
                if (!prev.isUrgent && item.isUrgent) return false;
                // Check date sort (secondary)
                return new Date(prev.isoDate) >= new Date(item.isoDate);
            });

            console.log('Sorted correctly:', isSorted);
        }
    } catch (e) {
        console.error('Error:', e.message);
    }
}

testGlobalUrgency();
