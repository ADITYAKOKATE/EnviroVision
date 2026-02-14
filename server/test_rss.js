const Parser = require('rss-parser');
const axios = require('axios');

const parser = new Parser({
    customFields: {
        item: [
            ['geo:lat', 'lat'],
            ['geo:long', 'long'],
            ['georss:point', 'point'],
            ['gdacs:country', 'country'],
            ['gdacs:episodealertlevel', 'alertlevel'],
            ['gdacs:eventtype', 'eventtype']
        ]
    }
});

async function testFeed() {
    const url = 'https://gdacs.org/xml/rss.xml';
    try {
        console.log('Fetching via axios...');
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
                'Accept': 'application/rss+xml, application/xml, text/xml, */*'
            }
        });

        console.log('Fetch successful. Parsing...');
        const feed = await parser.parseString(response.data);

        console.log('Feed title:', feed.title);
        if (feed.items.length > 0) {
            console.log('First item:', JSON.stringify(feed.items[0], null, 2));
        }
    } catch (e) {
        console.error('Error:', e.message);
        if (e.response) {
            console.error('Status:', e.response.status);
        }
    }
}

testFeed();
