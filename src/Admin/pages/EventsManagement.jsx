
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
        <section className="admin-content">

            <div className="admin-welcome">
                <h1>Events Management</h1>
                <p>Add and manage village events and celebrations.</p>
            </div>

            <div className="event-form-section">
                <h2>{editingId ? "Edit Event" : "Add New Event"}</h2>

                <form onSubmit={handleSubmit}>
                    <div className="event-form-grid">

                        <div>
                            <label>Event Title</label>
                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Enter event title"
                                required
                            />
                        </div>

                        <div>
                            <label>Event Date</label>
                            <input
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                required
                            />
                        </div>

                        <div>
                            <label>Event Time</label>
                            <input
                                type="time"
                                value={time}
                                onChange={(e) => setTime(e.target.value)}
                                required
                            />
                        </div>

                        <div>
                            <label>Event Location</label>
                            <input
                                type="text"
                                value={location}
                                onChange={(e) => setLocation(e.target.value)}
                                placeholder="Enter event location"
                                required
                            />
                        </div>

                        <div className="event-description">
                            <label>Event Description</label>
                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Enter event details"
                                rows="4"
                                required
                            />
                        </div>

                    </div>

                    <div className="event-form-actions">
                        <button type="submit">
                            {editingId ? "Update Event" : "Add Event"}
                        </button>

                        {editingId && (
                            <button type="button" onClick={resetForm}>
                                Cancel
                            </button>
                        )}
                    </div>
                </form>
            </div>

            <div className="event-list-section">
                <h2>All Events ({events.length})</h2>

                {loading ? (
                    <p>Loading events...</p>
                ) : error ? (
                    <p>{error}</p>
                ) : events.length === 0 ? (
                    <div className="event-empty">
                        <i className="fa-solid fa-calendar-days"></i>
                        <h3>No Events Available</h3>
                        <p>Add an event using the form above.</p>
                    </div>
                ) : (
                    <div className="event-list">
                        {events.map((event) => (
                            <div className="event-card" key={event._id}>

                                <div className="event-card-info">
                                    <h3>{event.title}</h3>
                                    <p><strong>Date:</strong> {event.date}</p>
                                    <p><strong>Time:</strong> {event.time}</p>
                                    <p><strong>Location:</strong> {event.location}</p>
                                    <p>{event.description}</p>

                                    <span className={`event-status ${event.status.toLowerCase()}`}>
                                        {event.status}
                                    </span>
                                </div>

                                <div className="event-card-actions">
                                    <button onClick={() => handleEdit(event)}>
                                        Edit
                                    </button>

                                    <button onClick={() => toggleStatus(event._id)}>
                                        {event.status === "Published"
                                            ? "Unpublish"
                                            : "Publish"}
                                    </button>

                                    <button onClick={() => handleDelete(event._id)}>
                                        Delete
                                    </button>
                                </div>

                            </div>
                        ))}
                    </div>
                )}
            </div>

        </section>
    );
}

export default EventsManagement;
