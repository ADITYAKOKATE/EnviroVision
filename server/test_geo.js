const axios = require('axios');
const Parser = require('rss-parser');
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

async function testGeoExtraction() {
    try {
        console.log('Fetching GDACS feed...');
        const url = 'https://gdacs.org/xml/rss.xml';
        const { data } = await axios.get(url);
        const feed = await parser.parseString(data);

        console.log(`Found ${feed.items.length} items`);
        if (feed.items.length > 0) {
            const item = feed.items[0];
            console.log('Sample item:', item.title);
            console.log('EventType:', item.eventtype);
            console.log('AlertLevel:', item.alertlevel);
        }
    } catch (e) {
        console.error('Error:', e.message);
    }
}

testGeoExtraction();
