import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PublicPageShell from "./PublicPageShell";
import "./GalleryPages.css";

const API_URL =
    import.meta.env.VITE_API_URL || "https://datti-venkayyapeta.onrender.com";

const LEGACY_ARCHIVE_SLUG = "village-memories-archive";

function formatEventDate(value) {
    if (!value) return "";
    const d = new Date(value + (value.length === 10 ? "T00:00:00" : ""));
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

async function fetchPublishedAlbumsWithFallback() {
    const response = await fetch(`${API_URL}/api/gallery/events`);

    if (response.ok) {
        const data = await response.json().catch(() => ({}));
        if (data.success) {
            return data.events || [];
        }
    }

    // Backward-compatible fallback while an older backend (without /events) is still deployed:
    // its router.use(protectAdmin) returns 401/404 for /api/gallery/events.
    if (response.status === 401 || response.status === 404) {
        const legacyRes = await fetch(`${API_URL}/api/gallery`);
        const legacyData = await legacyRes.json().catch(() => ({}));

        if (legacyRes.ok && legacyData.success) {
            const photos = legacyData.photos || [];
            if (photos.length === 0) return [];
            return [
                {
                    _id: "legacy-archive",
                    title: "Village Memories Archive",
                    slug: LEGACY_ARCHIVE_SLUG,
                    description: "Published photographs from Datti Venkayyapeta.",
                    eventDate: "",
                    coverPhotoUrl: photos[0].imageUrl,
                    photoCount: photos.length,
                    isLegacy: true
                }
            ];
        }
    }

    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || "Unable to load gallery events.");
}

function GalleryPage() {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        const loadEvents = async () => {
            try {
                setLoading(true);
                setError("");

                const albums = await fetchPublishedAlbumsWithFallback();

                if (active) {
                    setEvents(albums);
                }
            } catch (err) {
                if (active) {
                    setError(err.message || "Unable to load gallery events.");
                    setEvents([]);
                }
            } finally {
                if (active) setLoading(false);
            }
        };

        loadEvents();
        return () => {
            active = false;
        };
    }, []);

    return (
        <PublicPageShell title="Village Gallery" fallback="/">
            <main className="gallery-albums-page">
                <div className="gallery-page-header">
                    <h1>Village Gallery</h1>
                    <p>
                        Explore photo albums from festivals, celebrations, and memorable events across Datti Venkayyapeta.
                    </p>
                </div>

                {loading ? (
                    <div className="gallery-state-box">
                        <i className="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
                        <h2>Loading Gallery Albums...</h2>
                    </div>
                ) : error ? (
                    <div className="gallery-state-box">
                        <i className="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
                        <h2>Unable to Load Gallery</h2>
                        <p>{error}</p>
                    </div>
                ) : events.length === 0 ? (
                    <div className="gallery-state-box">
                        <i className="fa-solid fa-images" aria-hidden="true"></i>
                        <h2>No Photo Albums Yet</h2>
                        <p>
                            Published village event albums will appear here as soon as they are added by administrators.
                        </p>
                    </div>
                ) : (
                    <div className="gallery-albums-grid">
                        {events.map((event) => (
                            <Link
                                to={`/gallery/${event.slug}`}
                                className="gallery-album-card"
                                key={event._id || event.slug}
                            >
                                <div className="gallery-album-cover">
                                    {event.coverPhotoUrl ? (
                                        <img
                                            src={event.coverPhotoUrl}
                                            alt={event.title}
                                            loading="lazy"
                                        />
                                    ) : null}

                                    <span className="gallery-photo-count-badge">
                                        <i className="fa-solid fa-images" aria-hidden="true"></i>
                                        {event.photoCount}{" "}
                                        {event.photoCount === 1 ? "Photo" : "Photos"}
                                    </span>
                                </div>

                                <div className="gallery-album-body">
                                    {event.eventDate && (
                                        <span className="gallery-album-date">
                                            <i className="fa-regular fa-calendar" aria-hidden="true"></i>
                                            {formatEventDate(event.eventDate)}
                                        </span>
                                    )}

                                    <h2>{event.title}</h2>

                                    {event.description && <p>{event.description}</p>}

                                    <span className="gallery-album-cta">
                                        <span>View Album</span>
                                        <i className="fa-solid fa-arrow-right" aria-hidden="true"></i>
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </main>
        </PublicPageShell>
    );
}

export default GalleryPage;
