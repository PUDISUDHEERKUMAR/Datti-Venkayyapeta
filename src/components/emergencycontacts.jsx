
import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "https://datti-venkayyapeta.onrender.com";

function EmergencyContacts() {
    const [contacts, setContacts] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadContacts = async () => {
            try {
                const response = await fetch(`${API_URL}/api/contacts`);
                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error(data.message || "Unable to load contacts");
                }

                setContacts(data.contacts || []);
            } catch (error) {
                console.error("Error loading contacts:", error);
                setContacts([]);
            } finally {
                setLoading(false);
            }
        };

        loadContacts();
    }, []);

    return (
        <section className="emergency-contacts" id="emergency-contacts">
            <h2>Emergency Contacts</h2>
            <p>Important contacts for immediate assistance</p>

            {loading ? (
                <p>Loading contacts...</p>
            ) : contacts.length === 0 ? (
                <p>No emergency contacts available yet.</p>
            ) : (
                <div className="contact-grid">
                    {contacts.map((contact) => (
                        <div className="contact-card" key={contact._id}>
                            <i className="fa-solid fa-phone"></i>

                            <h3>{contact.name}</h3>
                            <p>{contact.service}</p>
                            <p>{contact.phone}</p>
                            <p>{contact.address}</p>

                            <a href={`tel:${contact.phone}`}>
                                Call Now
                            </a>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}

export default EmergencyContacts;
