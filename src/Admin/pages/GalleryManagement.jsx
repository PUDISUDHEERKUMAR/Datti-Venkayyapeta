import { useCallback, useEffect, useRef, useState } from "react";
import { logActivity } from "../../utils/activityLogger";
import "./gallerymanagement.css";

const API_URL =
    import.meta.env.VITE_API_URL || "https://datti-venkayyapeta.onrender.com";

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const MAX_BATCH = 20;

function formatEventDate(value) {
    if (!value) return "No date set";
    const d = new Date(value + (value.length === 10 ? "T00:00:00" : ""));
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function GalleryManagement() {
    const [events, setEvents] = useState([]);
    const [legacyPhotos, setLegacyPhotos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    // Event create/edit form state
    const [editingEvent, setEditingEvent] = useState(null);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [eventDate, setEventDate] = useState("");

    const [coverFile, setCoverFile] = useState(null);
    const [coverPreview, setCoverPreview] = useState("");

    const [newPhotos, setNewPhotos] = useState([]); // [{ id, file, preview }]
    const [saving, setSaving] = useState(false);
    const [busyId, setBusyId] = useState(null);

    const coverInputRef = useRef(null);
    const photosInputRef = useRef(null);

    const getHeaders = () => ({
        Authorization: `Bearer ${sessionStorage.getItem("adminToken")}`
    });

    const loadEvents = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(`${API_URL}/api/gallery/admin/events`, {
                headers: getHeaders()
            });
            const data = await response.json().catch(() => ({}));

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to load gallery events.");
            }

            setEvents(data.events || []);
            setLegacyPhotos(data.legacyPhotos || []);
        } catch (err) {
            setError(err.message || "Unable to load gallery events.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadEvents();
    }, [loadEvents]);

    const clearBlobUrl = (url) => {
        if (url && url.startsWith("blob:")) {
            URL.revokeObjectURL(url);
        }
    };

    const resetForm = () => {
        setEditingEvent(null);
        setTitle("");
        setDescription("");
        setEventDate("");

        clearBlobUrl(coverPreview);
        setCoverFile(null);
        setCoverPreview("");

        newPhotos.forEach((item) => clearBlobUrl(item.preview));
        setNewPhotos([]);

        if (coverInputRef.current) coverInputRef.current.value = "";
        if (photosInputRef.current) photosInputRef.current.value = "";
    };

    const handleCoverChange = (e) => {
        setError("");
        const file = e.target.files?.[0];
        if (!file) return;

        if (!ALLOWED_TYPES.includes(file.type.toLowerCase())) {
            setError("Cover photo must be a JPG, PNG, or WebP image.");
            e.target.value = "";
            return;
        }

        if (file.size > MAX_FILE_SIZE) {
            setError("Cover photo must be 5 MB or smaller.");
            e.target.value = "";
            return;
        }

        clearBlobUrl(coverPreview);
        setCoverFile(file);
        setCoverPreview(URL.createObjectURL(file));
    };

    const handlePhotosChange = (e) => {
        setError("");
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;

        if (newPhotos.length + files.length > MAX_BATCH) {
            setError(`You can upload up to ${MAX_BATCH} event photos at once.`);
            e.target.value = "";
            return;
        }

        const accepted = [];
        for (const file of files) {
            if (!ALLOWED_TYPES.includes(file.type.toLowerCase())) {
                setError("All album photos must be JPG, PNG, or WebP images.");
                continue;
            }
            if (file.size > MAX_FILE_SIZE) {
                setError(`"${file.name}" exceeds the 5 MB limit and was skipped.`);
                continue;
            }
            accepted.push({
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                file,
                preview: URL.createObjectURL(file)
            });
        }

        setNewPhotos((prev) => [...prev, ...accepted]);
        e.target.value = "";
    };

    const removePendingPhoto = (id) => {
        setNewPhotos((prev) => {
            const target = prev.find((item) => item.id === id);
            if (target) clearBlobUrl(target.preview);
            return prev.filter((item) => item.id !== id);
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccessMessage("");

        const trimmedTitle = title.trim();
        if (trimmedTitle.length < 2) {
            setError("Please enter an event title (at least 2 characters).");
            return;
        }

        if (!editingEvent && !coverFile) {
            setError("Please upload a separate cover photo for this event.");
            return;
        }

        setSaving(true);

        try {
            const formData = new FormData();
            formData.append("title", trimmedTitle);
            formData.append("description", description.trim());
            formData.append("eventDate", eventDate);

            if (coverFile) {
                formData.append("coverPhoto", coverFile);
            }

            newPhotos.forEach((item) => {
                formData.append("photos", item.file);
            });

            const url = editingEvent
                ? `${API_URL}/api/gallery/admin/events/${editingEvent._id}`
                : `${API_URL}/api/gallery/admin/events`;

            const response = await fetch(url, {
                method: editingEvent ? "PUT" : "POST",
                headers: getHeaders(),
                body: formData
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to save gallery event.");
            }

            logActivity(
                editingEvent ? "Gallery Event Updated" : "Gallery Event Created",
                trimmedTitle
            );

            setSuccessMessage(data.message || "Gallery event saved successfully.");

            if (editingEvent) {
                // Stay in edit mode with fresh server data if desired, or reset cleanly
                setEditingEvent(data.event);
                setCoverFile(null);
                clearBlobUrl(coverPreview);
                setCoverPreview(data.event.coverPhoto?.imageUrl || "");
                newPhotos.forEach((item) => clearBlobUrl(item.preview));
                setNewPhotos([]);
                if (coverInputRef.current) coverInputRef.current.value = "";
                if (photosInputRef.current) photosInputRef.current.value = "";
            } else {
                resetForm();
            }

            await loadEvents();
        } catch (err) {
            setError(err.message || "Unable to save gallery event.");
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (event) => {
        clearBlobUrl(coverPreview);
        newPhotos.forEach((item) => clearBlobUrl(item.preview));

        setEditingEvent(event);
        setTitle(event.title || "");
        setDescription(event.description || "");
        setEventDate(event.eventDate || "");
        setCoverFile(null);
        setCoverPreview(event.coverPhoto?.imageUrl || "");
        setNewPhotos([]);
        setError("");
        setSuccessMessage("");

        if (coverInputRef.current) coverInputRef.current.value = "";
        if (photosInputRef.current) photosInputRef.current.value = "";

        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleToggleStatus = async (event) => {
        setBusyId(event._id);
        setError("");
        setSuccessMessage("");

        try {
            const response = await fetch(
                `${API_URL}/api/gallery/admin/events/${event._id}/status`,
                {
                    method: "PATCH",
                    headers: getHeaders()
                }
            );

            const data = await response.json().catch(() => ({}));

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to update status.");
            }

            logActivity(
                data.event.status === "Published"
                    ? "Gallery Event Published"
                    : "Gallery Event Unpublished",
                event.title
            );

            setSuccessMessage(data.message);
            await loadEvents();
        } catch (err) {
            setError(err.message || "Unable to update status.");
        } finally {
            setBusyId(null);
        }
    };

    const handleDeleteExistingPhoto = async (eventId, photoId) => {
        if (!window.confirm("Remove this photograph from the event album?")) {
            return;
        }

        setBusyId(photoId);
        setError("");
        setSuccessMessage("");

        try {
            const response = await fetch(
                `${API_URL}/api/gallery/admin/events/${eventId}/photos/${photoId}`,
                {
                    method: "DELETE",
                    headers: getHeaders()
                }
            );

            const data = await response.json().catch(() => ({}));

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to remove photo.");
            }

            setEditingEvent(data.event);
            setSuccessMessage("Photo removed from album.");
            await loadEvents();
        } catch (err) {
            setError(err.message || "Unable to remove photo.");
        } finally {
            setBusyId(null);
        }
    };

    const handleDeleteEvent = async (event) => {
        const photoMsg =
            event.photoCount > 0
                ? ` and all ${event.photoCount} photo(s) inside it`
                : "";
        if (
            !window.confirm(
                `Permanently delete event album "${event.title}"${photoMsg}? This cannot be undone.`
            )
        ) {
            return;
        }

        setBusyId(event._id);
        setError("");
        setSuccessMessage("");

        try {
            const response = await fetch(
                `${API_URL}/api/gallery/admin/events/${event._id}`,
                {
                    method: "DELETE",
                    headers: getHeaders()
                }
            );

            const data = await response.json().catch(() => ({}));

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to delete event.");
            }

            logActivity("Gallery Event Deleted", event.title);
            setSuccessMessage(data.message || "Gallery event deleted.");

            if (editingEvent?._id === event._id) {
                resetForm();
            }

            await loadEvents();
        } catch (err) {
            setError(err.message || "Unable to delete event.");
        } finally {
            setBusyId(null);
        }
    };

    // Legacy single-photo actions (only shown when pre-album photos exist)
    const toggleLegacyStatus = async (photo) => {
        setBusyId(photo._id);
        setError("");
        try {
            const response = await fetch(
                `${API_URL}/api/gallery/admin/${photo._id}/status`,
                { method: "PATCH", headers: getHeaders() }
            );
            const data = await response.json().catch(() => ({}));
            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to update legacy photo status.");
            }
            await loadEvents();
        } catch (err) {
            setError(err.message);
        } finally {
            setBusyId(null);
        }
    };

    const deleteLegacyPhoto = async (photo) => {
        if (!window.confirm(`Delete legacy photo "${photo.title}"?`)) return;
        setBusyId(photo._id);
        setError("");
        try {
            const response = await fetch(
                `${API_URL}/api/gallery/admin/${photo._id}`,
                { method: "DELETE", headers: getHeaders() }
            );
            const data = await response.json().catch(() => ({}));
            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to delete legacy photo.");
            }
            await loadEvents();
        } catch (err) {
            setError(err.message);
        } finally {
            setBusyId(null);
        }
    };

    return (
        <section className="admin-content gallery-management-page">
            <div className="admin-page-header">
                <div className="admin-page-header-text">
                    <h1>Gallery Albums</h1>
                    <p>
                        Create event-based photo albums with an independent cover photo and multiple event photographs.
                    </p>
                </div>
            </div>

            {error && (
                <div className="admin-error-banner" role="alert">
                    <i className="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
                    <span>{error}</span>
                </div>
            )}

            {successMessage && (
                <div className="gallery-success-banner" role="status">
                    <i className="fa-solid fa-circle-check" aria-hidden="true"></i>
                    <span>{successMessage}</span>
                </div>
            )}

            {/* Create / Edit Event Album Form */}
            <div className="admin-panel gallery-form-section">
                <div className="admin-panel-header">
                    <h2>
                        {editingEvent
                            ? `Manage Album: ${editingEvent.title}`
                            : "Create New Gallery Event"}
                    </h2>
                    {editingEvent && (
                        <span className="admin-status-badge draft">Editing Album</span>
                    )}
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="gallery-form-grid">
                        <div className="admin-field">
                            <label htmlFor="gallery-event-title">Event Title *</label>
                            <input
                                id="gallery-event-title"
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="e.g. Vinayaka Nimarjan 2026"
                                maxLength={140}
                                required
                                disabled={saving}
                            />
                        </div>

                        <div className="admin-field">
                            <label htmlFor="gallery-event-date">
                                Event Date <span className="gallery-field-hint">(Optional)</span>
                            </label>
                            <input
                                id="gallery-event-date"
                                type="date"
                                value={eventDate}
                                onChange={(e) => setEventDate(e.target.value)}
                                disabled={saving}
                            />
                        </div>

                        <div className="admin-field gallery-full-row">
                            <label htmlFor="gallery-event-description">Event Description</label>
                            <textarea
                                id="gallery-event-description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Write a short description about this village event..."
                                rows="3"
                                maxLength={1500}
                                disabled={saving}
                            />
                        </div>

                        {/* Independent Cover Photo */}
                        <div className="admin-field gallery-full-row">
                            <label htmlFor="gallery-cover-input">
                                Event Cover Photo {!editingEvent && "*"}{" "}
                                <span className="gallery-field-hint">
                                    (Separate from album photos · JPG, PNG, WebP · max 5 MB)
                                </span>
                            </label>
                            <input
                                ref={coverInputRef}
                                id="gallery-cover-input"
                                type="file"
                                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                                onChange={handleCoverChange}
                                disabled={saving}
                            />

                            {coverPreview && (
                                <div className="gallery-cover-preview-box">
                                    <div className="gallery-preview-frame">
                                        <img src={coverPreview} alt="Event cover preview" />
                                    </div>
                                    <div className="gallery-cover-preview-meta">
                                        <strong>
                                            {coverFile ? "New cover selected" : "Current event cover"}
                                        </strong>
                                        <span>
                                            Shown as the album card thumbnail on the Gallery page.
                                        </span>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Multiple Album Photos */}
                        <div className="admin-field gallery-full-row">
                            <label htmlFor="gallery-photos-input">
                                {editingEvent ? "Add More Event Photos" : "Upload Event Photos"}{" "}
                                <span className="gallery-field-hint">
                                    (Select multiple images · up to {MAX_BATCH} at once · max 5 MB each)
                                </span>
                            </label>
                            <input
                                ref={photosInputRef}
                                id="gallery-photos-input"
                                type="file"
                                multiple
                                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                                onChange={handlePhotosChange}
                                disabled={saving}
                            />

                            {newPhotos.length > 0 && (
                                <div className="gallery-pending-wrap">
                                    <p className="gallery-sub-label">
                                        Ready to upload ({newPhotos.length})
                                    </p>
                                    <div className="gallery-thumb-grid">
                                        {newPhotos.map((item) => (
                                            <div className="gallery-thumb-card" key={item.id}>
                                                <img src={item.preview} alt="Pending upload" />
                                                <button
                                                    type="button"
                                                    className="gallery-thumb-remove"
                                                    onClick={() => removePendingPhoto(item.id)}
                                                    aria-label="Remove selected photo"
                                                    disabled={saving}
                                                >
                                                    <i className="fa-solid fa-xmark" aria-hidden="true"></i>
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Existing Photos Inside Editing Album */}
                    {editingEvent && (
                        <div className="gallery-existing-photos">
                            <p className="gallery-sub-label">
                                Saved Photos in This Album ({editingEvent.photos?.length || 0})
                            </p>

                            {!editingEvent.photos || editingEvent.photos.length === 0 ? (
                                <p className="gallery-empty-inline">
                                    No album photos uploaded yet. Use the upload field above to add photos.
                                </p>
                            ) : (
                                <div className="gallery-thumb-grid">
                                    {editingEvent.photos.map((photo, idx) => (
                                        <div className="gallery-thumb-card" key={photo._id}>
                                            <img
                                                src={photo.imageUrl}
                                                alt={`${editingEvent.title} photo ${idx + 1}`}
                                            />
                                            <button
                                                type="button"
                                                className="gallery-thumb-remove danger"
                                                disabled={busyId === photo._id || saving}
                                                onClick={() =>
                                                    handleDeleteExistingPhoto(
                                                        editingEvent._id,
                                                        photo._id
                                                    )
                                                }
                                                aria-label="Delete photo from album"
                                                title="Delete photo"
                                            >
                                                <i
                                                    className={`fa-solid ${
                                                        busyId === photo._id
                                                            ? "fa-spinner fa-spin"
                                                            : "fa-trash"
                                                    }`}
                                                    aria-hidden="true"
                                                ></i>
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    <div className="gallery-form-actions">
                        <button
                            type="submit"
                            className="admin-btn admin-btn-primary"
                            disabled={saving}
                        >
                            <i
                                className={`fa-solid ${
                                    saving
                                        ? "fa-spinner fa-spin"
                                        : editingEvent
                                            ? "fa-check"
                                            : "fa-folder-plus"
                                }`}
                                aria-hidden="true"
                            ></i>
                            {saving
                                ? "Saving Album..."
                                : editingEvent
                                    ? "Save Album Changes"
                                    : "Create Gallery Event"}
                        </button>

                        {editingEvent && (
                            <button
                                type="button"
                                className="admin-btn admin-btn-secondary"
                                onClick={resetForm}
                                disabled={saving}
                            >
                                Done / New Event
                            </button>
                        )}
                    </div>
                </form>
            </div>

            {/* Event Albums List */}
            <div className="admin-panel gallery-list-section">
                <div className="admin-panel-header">
                    <h2>All Gallery Events</h2>
                    <span className="admin-count-pill">{events.length}</span>
                </div>

                {loading ? (
                    <div className="admin-empty-state">
                        <i className="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
                        <h3>Loading gallery events...</h3>
                    </div>
                ) : events.length === 0 ? (
                    <div className="admin-empty-state">
                        <i className="fa-solid fa-images" aria-hidden="true"></i>
                        <h3>No Event Albums Yet</h3>
                        <p>
                            Create your first village event album using the form above.
                        </p>
                    </div>
                ) : (
                    <div className="gallery-admin-grid">
                        {events.map((event) => (
                            <article className="gallery-admin-card" key={event._id}>
                                <div className="gallery-admin-media">
                                    {event.coverPhoto?.imageUrl && (
                                        <img
                                            src={event.coverPhoto.imageUrl}
                                            alt={event.title}
                                        />
                                    )}
                                    <span className="gallery-admin-count-badge">
                                        <i className="fa-solid fa-images" aria-hidden="true"></i>
                                        {event.photoCount}
                                    </span>
                                </div>

                                <div className="gallery-admin-info">
                                    <div className="gallery-admin-top">
                                        <h3>{event.title}</h3>
                                        <span
                                            className={`admin-status-badge ${(event.status || "draft").toLowerCase()}`}
                                        >
                                            {event.status}
                                        </span>
                                    </div>

                                    <p className="gallery-admin-date">
                                        <i className="fa-regular fa-calendar" aria-hidden="true"></i>
                                        {formatEventDate(event.eventDate)}
                                    </p>

                                    {event.description && (
                                        <p className="gallery-admin-description">
                                            {event.description}
                                        </p>
                                    )}

                                    <div className="gallery-card-actions">
                                        <button
                                            type="button"
                                            className="admin-btn admin-btn-secondary admin-btn-sm"
                                            onClick={() => handleEdit(event)}
                                        >
                                            <i className="fa-solid fa-pen" aria-hidden="true"></i>
                                            Manage
                                        </button>

                                        <button
                                            type="button"
                                            className={`admin-btn admin-btn-sm ${
                                                event.status === "Published"
                                                    ? "admin-btn-gold"
                                                    : "admin-btn-success-soft"
                                            }`}
                                            disabled={busyId === event._id}
                                            onClick={() => handleToggleStatus(event)}
                                        >
                                            <i
                                                className={`fa-solid ${
                                                    event.status === "Published"
                                                        ? "fa-eye-slash"
                                                        : "fa-globe"
                                                }`}
                                                aria-hidden="true"
                                            ></i>
                                            {event.status === "Published"
                                                ? "Unpublish"
                                                : "Publish"}
                                        </button>

                                        <button
                                            type="button"
                                            className="admin-btn admin-btn-danger-soft admin-btn-sm"
                                            disabled={busyId === event._id}
                                            onClick={() => handleDeleteEvent(event)}
                                        >
                                            <i className="fa-solid fa-trash" aria-hidden="true"></i>
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>

            {/* Existing Legacy Single Photos (preserved without data loss) */}
            {legacyPhotos.length > 0 && (
                <div className="admin-panel gallery-list-section">
                    <div className="admin-panel-header">
                        <h2>Legacy Archive Photos</h2>
                        <span className="admin-count-pill">{legacyPhotos.length}</span>
                    </div>
                    <p className="gallery-legacy-note">
                        These photos were uploaded before event albums were introduced. Published archive photos remain visible inside the &ldquo;Village Memories Archive&rdquo; album on <code>/gallery</code>.
                    </p>

                    <div className="gallery-admin-grid">
                        {legacyPhotos.map((photo) => (
                            <article className="gallery-admin-card" key={photo._id}>
                                <div className="gallery-admin-media">
                                    <img src={photo.imageUrl} alt={photo.title} />
                                </div>
                                <div className="gallery-admin-info">
                                    <div className="gallery-admin-top">
                                        <h3>{photo.title}</h3>
                                        <span
                                            className={`admin-status-badge ${(photo.status || "draft").toLowerCase()}`}
                                        >
                                            {photo.status}
                                        </span>
                                    </div>
                                    {photo.description && (
                                        <p className="gallery-admin-description">
                                            {photo.description}
                                        </p>
                                    )}
                                    <div className="gallery-card-actions">
                                        <button
                                            type="button"
                                            className={`admin-btn admin-btn-sm ${
                                                photo.status === "Published"
                                                    ? "admin-btn-gold"
                                                    : "admin-btn-success-soft"
                                            }`}
                                            disabled={busyId === photo._id}
                                            onClick={() => toggleLegacyStatus(photo)}
                                        >
                                            {photo.status === "Published"
                                                ? "Unpublish"
                                                : "Publish"}
                                        </button>
                                        <button
                                            type="button"
                                            className="admin-btn admin-btn-danger-soft admin-btn-sm"
                                            disabled={busyId === photo._id}
                                            onClick={() => deleteLegacyPhoto(photo)}
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                </div>
            )}
        </section>
    );
}

export default GalleryManagement;
