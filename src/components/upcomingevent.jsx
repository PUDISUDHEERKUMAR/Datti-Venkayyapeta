
import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "https://datti-venkayyapeta.onrender.com";

function UpcomingEvents() {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadEvents() {
            try {
                const response = await fetch(`${API_URL}/api/events`);
                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error("Unable to load village events");
                }

                setEvents(data.events || []);

            } catch (error) {
                console.error("Unable to load village events:", error);
                setEvents([]);
            } finally {
                setLoading(false);
            }
        }

        loadEvents();
    }, []);

    return (
        <section className="upcoming-events" id="upcoming-events">
            <h2>Upcoming Village Events</h2>
            <p>Join us and be part of our village celebrations</p>

            {loading ? (
                <p>Loading events...</p>
            ) : events.length === 0 ? (
                <p>No upcoming events available.</p>
            ) : (
                <div className="events-grid">
                    {events.map((event) => (
                        <div className="event-card" key={event._id}>
                            <h3>{event.title}</h3>
                            <p><strong>Date:</strong> {event.date}</p>
                            <p><strong>Time:</strong> {event.time}</p>
                            <p><strong>Location:</strong> {event.location}</p>
                            <p>{event.description}</p>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}

export default UpcomingEvents;
