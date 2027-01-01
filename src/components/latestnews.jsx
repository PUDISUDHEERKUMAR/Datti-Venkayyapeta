
import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "https://datti-venkayyapeta.onrender.com";

function LatestNews({ showAll = false }) {
    const [news, setNews] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadNews() {
            try {
                const response = await fetch(
                    `${API_URL}/api/village-news`
                );

                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error("Unable to load village news");
                }

                const publishedNews = (data.news || [])
                    .filter((item) => item.status === "Published")
                    .sort((a, b) => {
                        return (
                            new Date(b.publishedAt || b.createdAt) -
                            new Date(a.publishedAt || a.createdAt)
                        );
                    });

                setNews(showAll ? publishedNews : publishedNews.slice(0, 5));

            } catch (error) {
                console.error("Unable to load village news:", error);
                setNews([]);
            } finally {
                setLoading(false);
            }
        }

        loadNews();
    }, [showAll]);

    return (
        <section className="latest-news" id="latest-news">
            <h2>Latest Village News</h2>
            <p>Stay updated with what's happening in our village</p>

            {loading ? (
                <p>Loading latest news...</p>
            ) : news.length === 0 ? (
                <p>No published news available yet.</p>
            ) : (
                <div className="news-grid">
                    {news.map((item) => (
                        <div className="news-card" key={item._id}>
                            <span>{item.category}</span>

                            <small>
                                {item.publishedAt
                                    ? new Date(item.publishedAt).toLocaleDateString("en-IN")
                                    : "Recently published"}
                            </small>

                            <h3>{item.title}</h3>

                            <p>{item.description}</p>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}

export default LatestNews;
