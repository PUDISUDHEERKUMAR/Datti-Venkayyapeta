import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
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
        month: "long",
        year: "numeric"
    });
}

function GalleryAlbumPage() {
    const { eventSlug } = useParams();
    const [event, setEvent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [lightboxIndex, setLightboxIndex] = useState(null);
    const touchStartX = useRef(null);

    useEffect(() => {
        let active = true;

        const loadAlbum = async () => {
            try {
                setLoading(true);
                setError("");
                setLightboxIndex(null);

                const response = await fetch(
                    `${API_URL}/api/gallery/events/${encodeURIComponent(eventSlug || "")}`
                );

                if (response.ok) {
                    const data = await response.json().catch(() => ({}));
                    if (data.success && data.event) {
                        if (active) setEvent(data.event);
                        return;
                    }
                }

                // Fallback for older deployed backend on legacy archive album
                if (
                    eventSlug === LEGACY_ARCHIVE_SLUG &&
                    (response.status === 401 || response.status === 404)
                ) {
                    const legacyRes = await fetch(`${API_URL}/api/gallery`);
                    const legacyData = await legacyRes.json().catch(() => ({}));
                    if (legacyRes.ok && legacyData.success) {
                        const legacyPhotos = legacyData.photos || [];
                        if (legacyPhotos.length === 0) {
                            throw new Error("Gallery album not found.");
                        }
                        if (active) {
                            setEvent({
                                _id: "legacy-archive",
                                title: "Village Memories Archive",
                                slug: LEGACY_ARCHIVE_SLUG,
                                description: "Published photographs from Datti Venkayyapeta.",
                                eventDate: "",
                                coverPhotoUrl: legacyPhotos[0].imageUrl,
                                photos: legacyPhotos.map((p) => ({
                                    _id: p._id,
                                    imageUrl: p.imageUrl,
                                    caption: p.title || p.description || "",
                                    uploadedAt: p.createdAt
                                })),
                                photoCount: legacyPhotos.length,
                                isLegacy: true
                            });
                        }
                        return;
                    }
                }

                const errData = await response.json().catch(() => ({}));
                throw new Error(errData.message || "Gallery album not found.");
            } catch (err) {
                if (active) {
                    setEvent(null);
                    setError(err.message || "Unable to load this photo album.");
                }
            } finally {
                if (active) setLoading(false);
            }
        };

        loadAlbum();
        return () => {
            active = false;
        };
    }, [eventSlug]);

    const photos = event?.photos || [];

    const closeLightbox = useCallback(() => setLightboxIndex(null), []);

    const showPrev = useCallback(() => {
        setLightboxIndex((prev) =>
            prev === null ? null : (prev - 1 + photos.length) % photos.length
        );
    }, [photos.length]);

    const showNext = useCallback(() => {
        setLightboxIndex((prev) =>
            prev === null ? null : (prev + 1) % photos.length
        );
    }, [photos.length]);

    // Keyboard navigation for lightbox
    useEffect(() => {
        if (lightboxIndex === null) return;

        const onKeyDown = (e) => {
            if (e.key === "Escape") closeLightbox();
            if (e.key === "ArrowLeft") showPrev();
            if (e.key === "ArrowRight") showNext();
        };

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [lightboxIndex, closeLightbox, showPrev, showNext]);

    const handleTouchStart = (e) => {
        touchStartX.current = e.touches?.[0]?.clientX ?? null;
    };

    const handleTouchEnd = (e) => {
        if (touchStartX.current === null || photos.length <= 1) return;
        const endX = e.changedTouches?.[0]?.clientX ?? touchStartX.current;
        const delta = endX - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(delta) >= 45) {
            if (delta < 0) showNext();
            else showPrev();
        }
    };

    const activePhoto =
        lightboxIndex !== null && photos[lightboxIndex] ? photos[lightboxIndex] : null;

    return (
        <PublicPageShell title={event?.title || "Gallery Album"} fallback="/gallery">
            <main className="gallery-albums-page">
                {loading ? (
                    <div className="gallery-state-box">
                        <i className="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
                        <h2>Loading Album...</h2>
                    </div>
                ) : error || !event ? (
                    <div className="gallery-state-box">
                        <i className="fa-solid fa-image-slash" aria-hidden="true"></i>
                        <h2>Album Not Found</h2>
                        <p>{error || "This gallery album does not exist or is not published yet."}</p>
                    </div>
                ) : (
                    <>
                        <section className="album-hero">
                            <div className="album-hero-cover">
                                {event.coverPhotoUrl && (
                                    <img
                                        src={event.coverPhotoUrl}
                                        alt={`${event.title} cover`}
                                    />
                                )}
                            </div>

                            <div className="album-hero-info">
                                <div className="album-meta-row">
                                    {event.eventDate && (
                                        <span className="album-meta-pill">
                                            <i className="fa-regular fa-calendar" aria-hidden="true"></i>
                                            {formatEventDate(event.eventDate)}
                                        </span>
                                    )}
                                    <span className="album-meta-pill green">
                                        <i className="fa-solid fa-images" aria-hidden="true"></i>
                                        {photos.length} {photos.length === 1 ? "Photo" : "Photos"}
                                    </span>
                                </div>

                                <h1>{event.title}</h1>

                                {event.description && <p>{event.description}</p>}
                            </div>
                        </section>

                        <h2 className="album-photos-heading">
                            Event Photographs
                            <span>{photos.length}</span>
                        </h2>

                        {photos.length === 0 ? (
                            <div className="gallery-state-box">
                                <i className="fa-regular fa-images" aria-hidden="true"></i>
                                <h3>No Event Photos Uploaded Yet</h3>
                                <p>More photos from this event will be added soon.</p>
                            </div>
                        ) : (
                            <div className="album-photos-grid">
                                {photos.map((photo, index) => (
                                    <button
                                        type="button"
                                        className="album-photo-tile"
                                        key={photo._id || index}
                                        onClick={() => setLightboxIndex(index)}
                                        aria-label={`Open photo ${index + 1} of ${photos.length}`}
                                    >
                                        <img
                                            src={photo.imageUrl}
                                            alt={photo.caption || `${event.title} photo ${index + 1}`}
                                            loading="lazy"
                                        />
                                        <span className="album-photo-zoom-hint" aria-hidden="true">
                                            <i className="fa-solid fa-magnifying-glass-plus"></i>
                                        </span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </>
                )}
            </main>

            {/* Fullscreen Lightbox Viewer */}
            {activePhoto && (
                <div
                    className="gallery-lightbox-overlay"
                    onClick={closeLightbox}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Photo viewer"
                >
                    <div className="lightbox-topbar" onClick={(e) => e.stopPropagation()}>
                        <span className="lightbox-counter">
                            {lightboxIndex + 1} / {photos.length}
                        </span>
                        <button
                            type="button"
                            className="lightbox-close-btn"
                            onClick={closeLightbox}
                            aria-label="Close photo viewer"
                        >
                            <i className="fa-solid fa-xmark" aria-hidden="true"></i>
                        </button>
                    </div>

                    <div
                        className="lightbox-stage"
                        onClick={(e) => e.stopPropagation()}
                        onTouchStart={handleTouchStart}
                        onTouchEnd={handleTouchEnd}
                    >
                        {photos.length > 1 && (
                            <button
                                type="button"
                                className="lightbox-nav-btn"
                                onClick={showPrev}
                                aria-label="Previous photo"
                            >
                                <i className="fa-solid fa-chevron-left" aria-hidden="true"></i>
                            </button>
                        )}

                        <div className="lightbox-image-wrap">
                            <img
                                src={activePhoto.imageUrl}
                                alt={
                                    activePhoto.caption ||
                                    `${event.title} photo ${lightboxIndex + 1}`
                                }
                            />
                            {activePhoto.caption && (
                                <p className="lightbox-caption">{activePhoto.caption}</p>
                            )}
                        </div>

                        {photos.length > 1 && (
                            <button
                                type="button"
                                className="lightbox-nav-btn"
                                onClick={showNext}
                                aria-label="Next photo"
                            >
                                <i className="fa-solid fa-chevron-right" aria-hidden="true"></i>
                            </button>
                        )}
                    </div>
                </div>
            )}
        </PublicPageShell>
    );
}

export default GalleryAlbumPage;
