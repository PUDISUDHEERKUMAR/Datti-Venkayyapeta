import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { usePWAInstall } from "../context/InstallContext";
import "./AppHome.css";

const API_URL =
    import.meta.env.VITE_API_URL || "https://datti-venkayyapeta.onrender.com";

const appFeatures = [
    { path: "/news", icon: "fa-newspaper", title: "Village News", desc: "Updates & notices", tone: "green" },
    { path: "/jobs", icon: "fa-briefcase", title: "Jobs", desc: "Local openings", tone: "forest" },
    { path: "/students", icon: "fa-graduation-cap", title: "Students", desc: "Village achievers", tone: "gold" },
    { path: "/gallery", icon: "fa-images", title: "Village Gallery", desc: "Event albums", tone: "green" },
    { path: "/events", icon: "fa-calendar-days", title: "Village Events", desc: "Festivals & meets", tone: "forest" },
    { path: "/farmers", icon: "fa-seedling", title: "Farmer Info", desc: "Crop & mandi prices", tone: "green" },
    { path: "/weather", icon: "fa-cloud-sun", title: "Weather", desc: "Live & 7-day forecast", tone: "gold" },
    { path: "/report-issue", icon: "fa-circle-exclamation", title: "Report Issue", desc: "Private report", tone: "danger" },
    { path: "/contacts", icon: "fa-phone", title: "Contacts", desc: "Emergency & help", tone: "slate" }
];

function AppHome() {
    const [latestNews, setLatestNews] = useState([]);
    const [upcomingEvents, setUpcomingEvents] = useState([]);
    const [loadingUpdates, setLoadingUpdates] = useState(true);
    const [showStats, setShowStats] = useState(false);
    const videoRef = useRef(null);

    const { canInstall, isInstalled, isAndroid, apkAvailable, apkUrl, promptInstall } =
        usePWAInstall();

    // Ensure automatic muted inline playback starts whenever the user opens the home screen
    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;
        video.muted = true;
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === "function") {
            playPromise.catch(() => {
                // Browser blocked autoplay until interaction; poster stays visible
            });
        }
    }, []);

    const handleVideoEnded = () => {
        setShowStats(true);
        const video = videoRef.current;
        if (video) {
            video.currentTime = 0;
            const playPromise = video.play();
            if (playPromise && typeof playPromise.catch === "function") {
                playPromise.catch(() => {});
            }
        }
    };

    useEffect(() => {
        let active = true;

        const loadDashboard = async () => {
            try {
                const [newsRes, eventsRes] = await Promise.allSettled([
                    fetch(`${API_URL}/api/village-news`).then((r) => r.json()),
                    fetch(`${API_URL}/api/events`).then((r) => r.json())
                ]);

                if (!active) return;

                if (newsRes.status === "fulfilled" && newsRes.value?.success) {
                    const published = (newsRes.value.news || [])
                        .filter((item) => item.status === "Published")
                        .sort(
                            (a, b) =>
                                new Date(b.publishedAt || b.createdAt) -
                                new Date(a.publishedAt || a.createdAt)
                        )
                        .slice(0, 3);
                    setLatestNews(published);
                }

                if (eventsRes.status === "fulfilled" && eventsRes.value?.success) {
                    setUpcomingEvents((eventsRes.value.events || []).slice(0, 2));
                }
            } catch (err) {
                console.error("App home feed error:", err);
            } finally {
                if (active) setLoadingUpdates(false);
            }
        };

        loadDashboard();
        return () => {
            active = false;
        };
    }, []);

    return (
        <main className="app-home">
            {/* App Welcome Card with Auto-Playing Village Video */}
            <section className="app-welcome-card">
                <video
                    ref={videoRef}
                    className="app-welcome-video"
                    src="/videos/vvv.mp4"
                    poster="/images/vlg.jpeg"
                    autoPlay
                    muted
                    playsInline
                    preload="auto"
                    onEnded={handleVideoEnded}
                    aria-hidden="true"
                />
                <div className="app-welcome-scrim" aria-hidden="true"></div>

                <div className="app-welcome-content">
                    <div className="app-welcome-top">
                        <img
                            src="/icons/pwa-192x192.png"
                            alt="Mana Ooru Mana Balam"
                            className="app-welcome-logo"
                        />
                        <div className="app-welcome-copy">
                            <span className="app-welcome-badge">
                                Datti Venkayyapeta · Badangi
                            </span>
                            <h2>Mana Ooru Mana Balam</h2>
                            <p>Rooted in Agriculture · United by Humanity</p>
                        </div>
                    </div>

                    {showStats && (
                        <div className="app-welcome-stats">
                            <div>
                                <strong>384</strong>
                                <span>Residents</span>
                            </div>
                            <div>
                                <strong>98</strong>
                                <span>Households</span>
                            </div>
                            <div>
                                <strong>190</strong>
                                <span>Male</span>
                            </div>
                            <div>
                                <strong>194</strong>
                                <span>Female</span>
                            </div>
                        </div>
                    )}
                </div>
            </section>

            {/* Real Native Install Strip (shown only when browser supports native install or APK exists) */}
            {!isInstalled && canInstall && (
                <section className="app-install-banner">
                    <div className="app-install-banner-info">
                        <i className="fa-solid fa-mobile-screen-button" aria-hidden="true"></i>
                        <div>
                            <strong>Get the Mana Ooru App</strong>
                            <span>Add directly to your device for instant access.</span>
                        </div>
                    </div>
                    <button
                        type="button"
                        className="app-install-banner-btn"
                        onClick={() => promptInstall()}
                    >
                        <i className="fa-solid fa-download" aria-hidden="true"></i>
                        <span>Install App</span>
                    </button>
                </section>
            )}

            {!isInstalled && !canInstall && isAndroid && apkAvailable && (
                <section className="app-install-banner apk">
                    <div className="app-install-banner-info">
                        <i className="fa-brands fa-android" aria-hidden="true"></i>
                        <div>
                            <strong>Android APK Available</strong>
                            <span>Download the official release app package.</span>
                        </div>
                    </div>
                    <a
                        href={apkUrl}
                        download="mana-ooru-mana-balam.apk"
                        className="app-install-banner-btn"
                    >
                        <i className="fa-solid fa-file-arrow-down" aria-hidden="true"></i>
                        <span>Download</span>
                    </a>
                </section>
            )}

            {/* Main App Features Grid */}
            <section className="app-section">
                <div className="app-section-header">
                    <h3>Explore Features</h3>
                </div>

                <div className="app-feature-grid">
                    {appFeatures.map((item) => (
                        <Link
                            to={item.path}
                            className="app-feature-tile"
                            key={item.path}
                        >
                            <div className={`app-feature-icon ${item.tone}`} aria-hidden="true">
                                <i className={`fa-solid ${item.icon}`}></i>
                            </div>
                            <div className="app-feature-text">
                                <strong>{item.title}</strong>
                                <span>{item.desc}</span>
                            </div>
                        </Link>
                    ))}
                </div>
            </section>

            {/* Live Latest Updates Feed */}
            <section className="app-section">
                <div className="app-section-header">
                    <h3>Latest Updates</h3>
                    <Link to="/news" className="app-section-link">
                        See All <i className="fa-solid fa-chevron-right" aria-hidden="true"></i>
                    </Link>
                </div>

                {loadingUpdates ? (
                    <div className="app-feed-empty">
                        <i className="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
                        <span>Loading latest announcements...</span>
                    </div>
                ) : latestNews.length === 0 ? (
                    <div className="app-feed-empty">
                        <i className="fa-regular fa-newspaper" aria-hidden="true"></i>
                        <span>No published announcements yet.</span>
                    </div>
                ) : (
                    <div className="app-feed-list">
                        {latestNews.map((item) => (
                            <Link to="/news" className="app-feed-card" key={item._id}>
                                <div className="app-feed-icon green" aria-hidden="true">
                                    <i className="fa-solid fa-bullhorn"></i>
                                </div>
                                <div className="app-feed-body">
                                    <span className="app-feed-tag">{item.category}</span>
                                    <h4>{item.title}</h4>
                                    <p>{item.description}</p>
                                </div>
                                <i className="fa-solid fa-chevron-right app-feed-arrow" aria-hidden="true"></i>
                            </Link>
                        ))}
                    </div>
                )}
            </section>

            {/* Upcoming Village Events Snapshot */}
            {upcomingEvents.length > 0 && (
                <section className="app-section">
                    <div className="app-section-header">
                        <h3>Upcoming Events</h3>
                        <Link to="/events" className="app-section-link">
                            See All <i className="fa-solid fa-chevron-right" aria-hidden="true"></i>
                        </Link>
                    </div>

                    <div className="app-feed-list">
                        {upcomingEvents.map((event) => (
                            <Link to="/events" className="app-feed-card" key={event._id}>
                                <div className="app-feed-icon gold" aria-hidden="true">
                                    <i className="fa-solid fa-calendar-day"></i>
                                </div>
                                <div className="app-feed-body">
                                    <span className="app-feed-tag gold">
                                        {event.date} {event.time ? `· ${event.time}` : ""}
                                    </span>
                                    <h4>{event.title}</h4>
                                    <p>{event.location}</p>
                                </div>
                                <i className="fa-solid fa-chevron-right app-feed-arrow" aria-hidden="true"></i>
                            </Link>
                        ))}
                    </div>
                </section>
            )}
        </main>
    );
}

export default AppHome;
