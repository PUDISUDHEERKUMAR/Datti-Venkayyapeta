import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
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

function Gallery() {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadEvents = async () => {
            try {
                const response = await fetch(`${API_URL}/api/gallery/events`);

                if (response.ok) {
                    const data = await response.json().catch(() => ({}));
                    if (data.success) {
                        setEvents(data.events || []);
                        return;
                    }
                }

                // Fallback for older deployed backend without /api/gallery/events
                if (response.status === 401 || response.status === 404) {
                    const legacyRes = await fetch(`${API_URL}/api/gallery`);
                    const legacyData = await legacyRes.json().catch(() => ({}));
                    if (legacyRes.ok && legacyData.success) {
                        const photos = legacyData.photos || [];
                        setEvents(
                            photos.length > 0
                                ? [
                                      {
                                          _id: "legacy-archive",
                                          title: "Village Memories Archive",
                                          slug: LEGACY_ARCHIVE_SLUG,
                                          description:
                                              "Published photographs from Datti Venkayyapeta.",
                                          eventDate: "",
                                          coverPhotoUrl: photos[0].imageUrl,
                                          photoCount: photos.length,
                                          isLegacy: true
                                      }
                                  ]
                                : []
                        );
                        return;
                    }
                }

                setEvents([]);
            } catch (error) {
                console.error("Unable to load gallery:", error);
                setEvents([]);
            } finally {
                setLoading(false);
            }
        };

        loadEvents();
    }, []);

    return (
        <section className="village-gallery" id="village-gallery">
            <h2>Village Gallery</h2>

            <p>Beautiful moments and event photo albums of our village</p>

            {loading ? (
                <p>Loading photo albums...</p>
            ) : events.length === 0 ? (
                <p>No photo albums available yet.</p>
            ) : (
                <>
                    <div className="village-gallery-grid">
                        {events.map((event) => (
                            <Link
                                to={`/gallery/${event.slug}`}
                                className="gallery-album-card"
                                key={event._id || event.slug}
                            >
                                <div className="gallery-album-cover">
                                    {event.coverPhotoUrl && (
                                        <img
                                            src={event.coverPhotoUrl}
                                            alt={event.title}
                                            loading="lazy"
                                        />
                                    )}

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
                                    <h3>{event.title}</h3>
                                    {event.description && <p>{event.description}</p>}
                                    <span className="gallery-album-cta">
                                        <span>View Album</span>
                                        <i className="fa-solid fa-arrow-right" aria-hidden="true"></i>
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>

                    <div className="gallery-home-cta-wrap">
                        <Link to="/gallery" className="gallery-home-cta">
                            <span>View All Albums</span>
                            <i className="fa-solid fa-arrow-right" aria-hidden="true"></i>
                        </Link>
                    </div>
                </>
            )}
        </section>
    );
}

export default Gallery;
