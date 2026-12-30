
const Parser = require("rss-parser");

const parser = new Parser();

const feeds = [
    {
        name: "ABP Agriculture",
        url: "https://telugu.abplive.com/agriculture/feed"
    },
    {
        name: "ABP Andhra Pradesh",
        url: "https://telugu.abplive.com/andhra-pradesh/feed"
    },
    {
        name: "Economic Times Agriculture",
        url: "https://agriculture.economictimes.indiatimes.com/rss/recentstories"
    },
    {
        name: "Google News - AP Agriculture Telugu",
        url: "https://news.google.com/rss/search?q=Andhra+Pradesh+%E0%B0%B5%E0%B1%8D%E0%B0%AF%E0%B0%B5%E0%B0%B8%E0%B0%BE%E0%B0%AF%E0%B0%82+%E0%B0%B0%E0%B1%88%E0%B0%A4%E0%B1%81%E0%B0%B2%E0%B1%81&hl=te-IN&gl=IN&ceid=IN:te"
    },
    {
        name: "Google News - National Agriculture Telugu",
        url: "https://news.google.com/rss/search?q=%E0%B0%AD%E0%B0%BE%E0%B0%B0%E0%B0%A4%E0%B0%A6%E0%B1%87%E0%B0%B6%E0%B0%82+%E0%B0%B5%E0%B1%8D%E0%B0%AF%E0%B0%B5%E0%B0%B8%E0%B0%BE%E0%B0%AF%E0%B0%82+%E0%B0%B0%E0%B1%88%E0%B0%A4%E0%B1%81%E0%B0%B2%E0%B1%81&hl=te-IN&gl=IN&ceid=IN:te"
    }
];

async function testFeeds() {
    console.log("FARMER CORNER - RSS FEED TEST");
    console.log("================================");

    for (const feed of feeds) {
        console.log("\n================================");
        console.log("SOURCE:", feed.name);
        console.log("================================");

        try {
            const result = await parser.parseURL(feed.url);

            console.log("Total articles:", result.items.length);

            if (!result.items.length) {
                console.log("No articles found.");
                continue;
            }

            result.items.slice(0, 10).forEach((item, index) => {
                console.log(`\nArticle ${index + 1}`);
                console.log("Title:", item.title || "N/A");
                console.log("Date:", item.pubDate || "N/A");
                console.log("Publisher:", item.creator || "N/A");
                console.log("Link:", item.link || "N/A");
            });

        } catch (error) {
            console.log("FEED ERROR:", error.message);
        }
    }

    console.log("\n================================");
    console.log("RSS TEST COMPLETED");
    console.log("================================");
}

testFeeds();
