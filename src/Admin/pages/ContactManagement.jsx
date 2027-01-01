import { useEffect, useState } from "react";
import { logActivity } from "../../utils/activityLogger";
import "./contactmanagement.css";

const API_URL =
    import.meta.env.VITE_API_URL ||
    "https://datti-venkayyapeta.onrender.com";

function ContactManagement() {
    const [contacts, setContacts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [name, setName] = useState("");
    const [service, setService] = useState("");
    const [phone, setPhone] = useState("");
    const [address, setAddress] = useState("");
    const [editingId, setEditingId] = useState(null);

    const getHeaders = () => ({
        Authorization: `Bearer ${sessionStorage.getItem("adminToken")}`,
        "Content-Type": "application/json"
    });

    // LOAD CONTACTS
    useEffect(() => {
        let isMounted = true;

        async function fetchContacts() {
            try {
                const response = await fetch(
                    `${API_URL}/api/contacts/admin/all`,
                    {
                        headers: getHeaders()
                    }
                );

                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error(
                        data.message || "Unable to load contacts"
                    );
                }

                if (isMounted) {
                    setContacts(data.contacts || []);
                }
            } catch (error) {
                console.error("Unable to load contacts:", error);

                if (isMounted) {
                    alert(error.message);
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        }

        fetchContacts();

        return () => {
            isMounted = false;
        };
    }, []);

    // RESET FORM
    function resetForm() {
        setName("");
        setService("");
        setPhone("");
        setAddress("");
        setEditingId(null);
    }

    // RELOAD CONTACTS AFTER ADMIN ACTIONS
    async function loadContacts() {
        try {
            const response = await fetch(
                `${API_URL}/api/contacts/admin/all`,
                {
                    headers: getHeaders()
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to load contacts"
                );
            }

            setContacts(data.contacts || []);
        } catch (error) {
            console.error("Unable to load contacts:", error);
            alert(error.message);
        }
    }

    // ADD / UPDATE CONTACT
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (
            !name.trim() ||
            !service ||
            !phone.trim() ||
            !address.trim()
        ) {
            alert("Please fill in all fields.");
            return;
        }

        if (!/^[0-9]{10}$/.test(phone.trim())) {
            alert("Enter a valid 10-digit mobile number.");
            return;
        }

        setSaving(true);

        try {
            const contactData = {
                name: name.trim(),
                service,
                phone: phone.trim(),
                address: address.trim()
            };

            const url = editingId
                ? `${API_URL}/api/contacts/admin/${editingId}`
                : `${API_URL}/api/contacts/admin`;

            const response = await fetch(url, {
                method: editingId ? "PUT" : "POST",
                headers: getHeaders(),
                body: JSON.stringify(contactData)
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to save contact"
                );
            }

            if (editingId) {
                logActivity(
                    "Emergency Contact Updated",
                    data.contact.name
                );

                alert("Contact updated successfully.");
            } else {
                logActivity(
                    "Emergency Contact Added",
                    data.contact.name
                );

                alert("Contact added successfully.");
            }

            resetForm();
            await loadContacts();

        } catch (error) {
            console.error("Contact save error:", error);
            alert(error.message);
        } finally {
            setSaving(false);
        }
    };

    // EDIT CONTACT
    const handleEdit = (contact) => {
        setName(contact.name);
        setService(contact.service);
        setPhone(contact.phone);
        setAddress(contact.address);
        setEditingId(contact._id);

        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    // DELETE CONTACT
    const handleDelete = async (id) => {
        const contact = contacts.find(
            (item) => item._id === id
        );

        if (!contact) return;

        if (
            !window.confirm(
                "Are you sure you want to delete this contact?"
            )
        ) {
            return;
        }

        try {
            const response = await fetch(
                `${API_URL}/api/contacts/admin/${id}`,
                {
                    method: "DELETE",
                    headers: getHeaders()
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to delete contact"
                );
            }

            logActivity(
                "Emergency Contact Deleted",
                contact.name
            );

            if (editingId === id) {
                resetForm();
            }

            await loadContacts();

            alert("Contact deleted successfully.");

        } catch (error) {
            console.error("Contact delete error:", error);
            alert(error.message);
        }
    };

    // PUBLISH / UNPUBLISH CONTACT
    const toggleStatus = async (id) => {
        const contact = contacts.find(
            (item) => item._id === id
        );

        if (!contact) return;

        const newStatus =
            contact.status === "Published"
                ? "Draft"
                : "Published";

        try {
            const response = await fetch(
                `${API_URL}/api/contacts/admin/${id}/status`,
                {
                    method: "PATCH",
                    headers: getHeaders(),
                    body: JSON.stringify({
                        status: newStatus
                    })
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to update status"
                );
            }

            logActivity(
                newStatus === "Published"
                    ? "Emergency Contact Published"
                    : "Emergency Contact Unpublished",
                contact.name
            );

            await loadContacts();

        } catch (error) {
            console.error("Contact status error:", error);
            alert(error.message);
        }
    };

    return (
        <section className="admin-content contact-management-page">
            <div className="admin-page-header">
                <div className="admin-page-header-text">
                    <h1>Emergency Contacts</h1>
                    <p>Manage important village emergency and public service contacts.</p>
                </div>
            </div>

            <div className="admin-panel contact-form-section">
                <div className="admin-panel-header">
                    <h2>{editingId ? "Edit Contact" : "Add New Contact"}</h2>
                    {editingId && (
                        <span className="admin-status-badge draft">Editing</span>
                    )}
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="contact-form-grid">
                        <div className="admin-field">
                            <label htmlFor="contact-name">Contact Person Name</label>
                            <input
                                id="contact-name"
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Enter contact name"
                                required
                            />
                        </div>

                        <div className="admin-field">
                            <label htmlFor="contact-service">Department / Service</label>
                            <select
                                id="contact-service"
                                value={service}
                                onChange={(e) => setService(e.target.value)}
                                required
                            >
                                <option value="">Select service</option>
                                <option value="Police">Police</option>
                                <option value="Ambulance">Ambulance</option>
                                <option value="Fire Service">Fire Service</option>
                                <option value="Hospital">Hospital</option>
                                <option value="Village Administration">Village Administration</option>
                                <option value="Electricity">Electricity</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>

                        <div className="admin-field">
                            <label htmlFor="contact-phone">Mobile Number</label>
                            <input
                                id="contact-phone"
                                type="tel"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                placeholder="Enter 10-digit mobile number"
                                maxLength="10"
                                required
                            />
                        </div>

                        <div className="admin-field">
                            <label htmlFor="contact-address">Address</label>
                            <input
                                id="contact-address"
                                type="text"
                                value={address}
                                onChange={(e) => setAddress(e.target.value)}
                                placeholder="Enter address"
                                required
                            />
                        </div>
                    </div>

                    <div className="contact-form-actions">
                        <button
                            type="submit"
                            className="admin-btn admin-btn-primary"
                            disabled={saving}
                        >
                            <i
                                className={`fa-solid ${editingId ? "fa-check" : "fa-plus"}`}
                                aria-hidden="true"
                            ></i>
                            {saving
                                ? "Saving..."
                                : editingId
                                    ? "Update Contact"
                                    : "Add Contact"}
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

            <div className="admin-panel contact-list-section">
                <div className="admin-panel-header">
                    <h2>All Contacts</h2>
                    <span className="admin-count-pill">{contacts.length}</span>
                </div>

                {loading ? (
                    <div className="admin-empty-state">
                        <i className="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
                        <h3>Loading contacts...</h3>
                    </div>
                ) : contacts.length === 0 ? (
                    <div className="admin-empty-state">
                        <i className="fa-solid fa-phone-volume" aria-hidden="true"></i>
                        <h3>No Contacts Available</h3>
                        <p>Add an emergency contact using the form above.</p>
                    </div>
                ) : (
                    <div className="contact-list">
                        {contacts.map((contact) => (
                            <article
                                className="admin-contact-card"
                                key={contact._id}
                            >
                                <div className="contact-card-top">
                                    <div className="contact-card-heading">
                                        <h3>{contact.name}</h3>
                                        <span className="contact-service-tag">
                                            <i className="fa-solid fa-building-shield" aria-hidden="true"></i>
                                            {contact.service}
                                        </span>
                                    </div>

                                    <span
                                        className={`admin-status-badge ${(contact.status || "draft").toLowerCase()}`}
                                    >
                                        {contact.status}
                                    </span>
                                </div>

                                <div className="contact-card-details">
                                    <a
                                        href={`tel:${contact.phone}`}
                                        className="contact-phone-pill"
                                    >
                                        <i className="fa-solid fa-phone" aria-hidden="true"></i>
                                        <span>{contact.phone}</span>
                                    </a>

                                    <p className="contact-address-line">
                                        <i className="fa-solid fa-location-dot" aria-hidden="true"></i>
                                        <span>{contact.address}</span>
                                    </p>
                                </div>

                                <div className="contact-card-actions">
                                    <button
                                        type="button"
                                        className="admin-btn admin-btn-secondary admin-btn-sm"
                                        onClick={() => handleEdit(contact)}
                                    >
                                        <i className="fa-solid fa-pen" aria-hidden="true"></i>
                                        Edit
                                    </button>

                                    <button
                                        type="button"
                                        className={`admin-btn admin-btn-sm ${
                                            contact.status === "Published"
                                                ? "admin-btn-gold"
                                                : "admin-btn-success-soft"
                                        }`}
                                        onClick={() => toggleStatus(contact._id)}
                                    >
                                        <i
                                            className={`fa-solid ${
                                                contact.status === "Published"
                                                    ? "fa-eye-slash"
                                                    : "fa-globe"
                                            }`}
                                            aria-hidden="true"
                                        ></i>
                                        {contact.status === "Published"
                                            ? "Unpublish"
                                            : "Publish"}
                                    </button>

                                    <button
                                        type="button"
                                        className="admin-btn admin-btn-danger-soft admin-btn-sm"
                                        onClick={() => handleDelete(contact._id)}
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

export default ContactManagement;
