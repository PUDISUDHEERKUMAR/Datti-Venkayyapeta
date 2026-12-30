
const Parser = require("rss-parser");

const parser = new Parser();

const NEWS_FEEDS = [
    {
        query: "ఆంధ్రప్రదేశ్ రైతులు వ్యవసాయం పంటలు when:7d"
    },
    {
        query: "భారతదేశం వ్యవసాయ వార్తలు రైతులు పంటలు when:7d"
    }
];

const MAX_NEWS = 8;
const CACHE_DURATION = 30 * 60 * 1000;
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

let newsCache = [];
let lastFetchTime = 0;
let fetchPromise = null;

const stopWords = new Set([
    "రైతు", "రైతులు", "రైతులకు", "రైతుల",
    "కోసం", "మరియు", "అని", "అంటూ",
    "పై", "లో", "కు", "తో", "ఒక",
    "గుడ్", "న్యూస్", "శుభవార్త",
    "కీలక", "ప్రభుత్వం", "వార్తలు",
    "ఆంధ్రప్రదేశ్", "ఏపీ", "భారతదేశం",
    "the", "and", "for", "with", "from",
    "this", "that", "are", "was"
]);

function cleanHtml(value = "") {
    return value
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&#(\d+);/g, (_, code) =>
            String.fromCodePoint(Number(code))
        )
        .replace(/\s+/g, " ")
        .trim();
}

function createFeedUrl(query) {
    const url = new URL(
        "https://news.google.com/rss/search"
    );

    url.searchParams.set("q", query);
    url.searchParams.set("hl", "te-IN");
    url.searchParams.set("gl", "IN");
    url.searchParams.set("ceid", "IN:te");

    return url.toString();
}

function getPublisher(title = "") {
    const parts = title.split(" - ");

    if (parts.length > 1) {
        return parts.pop().trim();
    }

    return "వార్తా సంస్థ";
}

function removePublisher(title = "") {
    const parts = title.split(" - ");

    if (parts.length > 1) {
        return parts.slice(0, -1).join(" - ").trim();
    }

    return title.trim();
}

function normalizeTitle(title = "") {
    return title
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, " ")
        .split(/\s+/)
        .filter(word =>
            word.length > 1 && !stopWords.has(word)
        );
}

function calculateSimilarity(text1, text2) {
    const words1 = new Set(normalizeTitle(text1));
    const words2 = new Set(normalizeTitle(text2));

    if (!words1.size || !words2.size) {
        return 0;
    }

    const common = [...words1].filter(word =>
        words2.has(word)
    ).length;

    return (2 * common) / (words1.size + words2.size);
}

function isSameStory(news1, news2) {
    const titleSimilarity = calculateSimilarity(
        news1.title,
        news2.title
    );

    const descriptionSimilarity = calculateSimilarity(
        news1.description,
        news2.description
    );

    // Strong title match
    if (titleSimilarity >= 0.55) {
        return true;
    }

    // Similar title and description
    if (
        titleSimilarity >= 0.35 &&
        descriptionSimilarity >= 0.35
    ) {
        return true;
    }

    return false;
}

async function fetchNews() {
    const allNews = [];

    for (const feed of NEWS_FEEDS) {
        try {
            const result = await parser.parseURL(
                createFeedUrl(feed.query)
            );

            for (const item of result.items || []) {
                const publishedDate = new Date(item.pubDate);

                if (Number.isNaN(publishedDate.getTime())) {
                    continue;
                }

                const age = Date.now() - publishedDate.getTime();

                if (age < 0 || age > SEVEN_DAYS) {
                    continue;
                }

                const originalTitle = cleanHtml(
                    item.title || ""
                );

                const title = removePublisher(originalTitle);

                if (!title || !item.link) {
                    continue;
                }

                allNews.push({
                    title,
                    description: cleanHtml(
                        item.contentSnippet ||
                        item.content ||
                        item.description ||
                        ""
                    ),
                    publisher: getPublisher(originalTitle),
                    link: item.link,
                    image: "",
                    publishedAt: publishedDate.toISOString(),
                    category: "వ్యవసాయ వార్తలు"
                });
            }
        } catch (error) {
            console.error(
                "News feed error:",
                error.message
            );
        }
    }

    // Newest articles first
    allNews.sort(
        (a, b) =>
            new Date(b.publishedAt) -
            new Date(a.publishedAt)
    );

    // Remove exact and similar stories
    const uniqueNews = [];

    for (const item of allNews) {
        const duplicate = uniqueNews.some(existing =>
            isSameStory(existing, item)
        );

        if (!duplicate) {
            uniqueNews.push(item);
        }
    }

    // Keep only 8 unique articles
    return uniqueNews.slice(0, MAX_NEWS);
}

async function getAgricultureNews() {
    // Return cached news if still fresh
    if (
        newsCache.length > 0 &&
        Date.now() - lastFetchTime < CACHE_DURATION
    ) {
        console.log("Returning cached agriculture news");
        return newsCache;
    }

    // Avoid multiple simultaneous RSS requests
    if (fetchPromise) {
        return fetchPromise;
    }

    fetchPromise = (async () => {
        try {
            const freshNews = await fetchNews();

            if (freshNews.length > 0) {
                newsCache = freshNews;
                lastFetchTime = Date.now();
            } else if (newsCache.length > 0) {
                console.log("No fresh news. Using previous cache.");
            }

            console.log("Agriculture News Updated");
            console.log("Unique News:", newsCache.length);

            return newsCache;

        } catch (error) {
            console.error(
                "Agriculture News Error:",
                error.message
            );

            return newsCache;

        } finally {
            fetchPromise = null;
        }
    })();

    return fetchPromise;
}

module.exports = getAgricultureNews;
