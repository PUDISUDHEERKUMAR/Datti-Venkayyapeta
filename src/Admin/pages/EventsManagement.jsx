import { useEffect, useState } from "react";
import { logActivity } from "../../utils/activityLogger";
import "./eventsmanagement.css";

const API_URL = import.meta.env.VITE_API_URL || "https://datti-venkayyapeta.onrender.com";

function EventsManagement() {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [title, setTitle] = useState("");
    const [date, setDate] = useState("");
    const [time, setTime] = useState("");
    const [location, setLocation] = useState("");
    const [description, setDescription] = useState("");
    const [editingId, setEditingId] = useState(null);

    const getAuthHeaders = () => ({
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionStorage.getItem("adminToken")}`
    });

    async function loadEvents() {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                `${API_URL}/api/events/admin/all`,
                { headers: getAuthHeaders() }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Failed to load events");
            }

            setEvents(data.events || []);

        } catch (err) {
            console.error("Load events error:", err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadEvents();
    }, []);

    const resetForm = () => {
        setTitle("");
        setDate("");
        setTime("");
        setLocation("");
        setDescription("");
        setEditingId(null);
    };

    async function handleSubmit(e) {
        e.preventDefault();

        if (!title.trim() || !date || !time || !location.trim() || !description.trim()) {
            alert("Please fill in all fields.");
            return;
        }

        try {
            setError("");

            const isEditing = Boolean(editingId);

            const response = await fetch(
                isEditing
                    ? `${API_URL}/api/events/admin/${editingId}`
                    : `${API_URL}/api/events/admin`,
                {
                    method: isEditing ? "PUT" : "POST",
                    headers: getAuthHeaders(),
                    body: JSON.stringify({
                        title: title.trim(),
                        date,
                        time,
                        location: location.trim(),
                        description: description.trim()
                    })
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to save event");
            }

            logActivity(
                isEditing ? "Event Updated" : "Event Added",
                title
            );

            resetForm();
            await loadEvents();

        } catch (err) {
            console.error("Save event error:", err);
            setError(err.message);
        }
    }

    const handleEdit = (event) => {
        setTitle(event.title);
        setDate(event.date);
        setTime(event.time);
        setLocation(event.location);
        setDescription(event.description);
        setEditingId(event._id);

        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    async function handleDelete(id) {
        const event = events.find((item) => item._id === id);

        if (!window.confirm("Are you sure you want to delete this event?")) {
            return;
        }

        try {
            const response = await fetch(
                `${API_URL}/api/events/admin/${id}`,
                {
                    method: "DELETE",
                    headers: getAuthHeaders()
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to delete event");
            }

            logActivity("Event Deleted", event?.title || "Village Event");

            if (editingId === id) {
                resetForm();
            }

            await loadEvents();

        } catch (err) {
            console.error("Delete event error:", err);
            setError(err.message);
        }
    }

    async function toggleStatus(id) {
        const event = events.find((item) => item._id === id);

        if (!event) return;

        const newStatus =
            event.status === "Published" ? "Draft" : "Published";

        try {
            const response = await fetch(
                `${API_URL}/api/events/admin/${id}/status`,
                {
                    method: "PATCH",
                    headers: getAuthHeaders(),
                    body: JSON.stringify({ status: newStatus })
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to update event status");
            }

            logActivity(
                newStatus === "Published"
                    ? "Event Published"
                    : "Event Unpublished",
                event.title
            );

            await loadEvents();

        } catch (err) {
            console.error("Event status error:", err);
            setError(err.message);
        }
    }

    return (
        <section className="admin-content events-management-page">
            <div className="admin-page-header">
                <div className="admin-page-header-text">
                    <h1>Events Management</h1>
                    <p>Add and manage village events, schedules, and celebrations.</p>
                </div>
            </div>

            {error && (
                <div className="admin-error-banner" role="alert">
                    <i className="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
                    <span>{error}</span>
                </div>
            )}

            <div className="admin-panel event-form-section">
                <div className="admin-panel-header">
                    <h2>{editingId ? "Edit Event" : "Add New Event"}</h2>
                    {editingId && (
                        <span className="admin-status-badge draft">Editing</span>
                    )}
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="event-form-grid">
                        <div className="admin-field">
                            <label htmlFor="event-title">Event Title</label>
                            <input
                                id="event-title"
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Enter event title"
                                required
                            />
                        </div>

                        <div className="admin-field">
                            <label htmlFor="event-location">Event Location</label>
                            <input
                                id="event-location"
                                type="text"
                                value={location}
                                onChange={(e) => setLocation(e.target.value)}
                                placeholder="Enter event location"
                                required
                            />
                        </div>

                        <div className="admin-field">
                            <label htmlFor="event-date">Event Date</label>
                            <input
                                id="event-date"
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                required
                            />
                        </div>

                        <div className="admin-field">
                            <label htmlFor="event-time">Event Time</label>
                            <input
                                id="event-time"
                                type="time"
                                value={time}
                                onChange={(e) => setTime(e.target.value)}
                                required
                            />
                        </div>

                        <div className="admin-field event-full-row">
                            <label htmlFor="event-description">Event Description</label>
                            <textarea
                                id="event-description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Enter event details"
                                rows="4"
                                required
                            />
                        </div>
                    </div>

                    <div className="event-form-actions">
                        <button type="submit" className="admin-btn admin-btn-primary">
                            <i
                                className={`fa-solid ${editingId ? "fa-check" : "fa-plus"}`}
                                aria-hidden="true"
                            ></i>
                            {editingId ? "Update Event" : "Add Event"}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                className="admin-btn admin-btn-secondary"
                                onClick={resetForm}
                            >
                                Cancel
                            </button>
                        )}
                    </div>
                </form>
            </div>

            <div className="admin-panel event-list-section">
                <div className="admin-panel-header">
                    <h2>All Events</h2>
                    <span className="admin-count-pill">{events.length}</span>
                </div>

                {loading ? (
                    <div className="admin-empty-state">
                        <i className="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
                        <h3>Loading events...</h3>
                    </div>
                ) : events.length === 0 ? (
                    <div className="admin-empty-state">
                        <i className="fa-solid fa-calendar-days" aria-hidden="true"></i>
                        <h3>No Events Available</h3>
                        <p>Add an event using the form above.</p>
                    </div>
                ) : (
                    <div className="event-list">
                        {events.map((event) => (
                            <article className="admin-event-card" key={event._id}>
                                <div className="event-card-top">
                                    <h3>{event.title}</h3>
                                    <span
                                        className={`admin-status-badge ${(event.status || "draft").toLowerCase()}`}
                                    >
                                        {event.status}
                                    </span>
                                </div>

                                <div className="event-card-meta">
                                    <span>
                                        <i className="fa-regular fa-calendar" aria-hidden="true"></i>
                                        {event.date}
                                    </span>
                                    <span>
                                        <i className="fa-regular fa-clock" aria-hidden="true"></i>
                                        {event.time}
                                    </span>
                                    <span>
                                        <i className="fa-solid fa-location-dot" aria-hidden="true"></i>
                                        {event.location}
                                    </span>
                                </div>

                                <p className="event-card-description">
                                    {event.description}
                                </p>

                                <div className="event-card-actions">
                                    <button
                                        type="button"
                                        className="admin-btn admin-btn-secondary admin-btn-sm"
                                        onClick={() => handleEdit(event)}
                                    >
                                        <i className="fa-solid fa-pen" aria-hidden="true"></i>
                                        Edit
                                    </button>

                                    <button
                                        type="button"
                                        className={`admin-btn admin-btn-sm ${
                                            event.status === "Published"
                                                ? "admin-btn-gold"
                                                : "admin-btn-success-soft"
                                        }`}
                                        onClick={() => toggleStatus(event._id)}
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
                                        onClick={() => handleDelete(event._id)}
                                    >
                                        <i className="fa-solid fa-trash" aria-hidden="true"></i>
                                        Delete
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}

export default EventsManagement;
