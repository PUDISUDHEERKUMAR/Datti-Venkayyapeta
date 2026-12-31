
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
        <section className="admin-content">

            <div className="admin-welcome">
                <h1>Emergency Contacts Management</h1>
                <p>
                    Manage important village emergency and service contacts.
                </p>
            </div>

            <div className="contact-form-section">

                <h2>
                    {editingId
                        ? "Edit Contact"
                        : "Add New Contact"}
                </h2>

                <form onSubmit={handleSubmit}>

                    <div className="contact-form-grid">

                        <div>
                            <label>Contact Person Name</label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) =>
                                    setName(e.target.value)
                                }
                                placeholder="Enter contact name"
                                required
                            />
                        </div>

                        <div>
                            <label>Department / Service</label>
                            <select
                                value={service}
                                onChange={(e) =>
                                    setService(e.target.value)
                                }
                                required
                            >
                                <option value="">
                                    Select service
                                </option>
                                <option value="Police">
                                    Police
                                </option>
                                <option value="Ambulance">
                                    Ambulance
                                </option>
                                <option value="Fire Service">
                                    Fire Service
                                </option>
                                <option value="Hospital">
                                    Hospital
                                </option>
                                <option value="Village Administration">
                                    Village Administration
                                </option>
                                <option value="Electricity">
                                    Electricity
                                </option>
                                <option value="Other">
                                    Other
                                </option>
                            </select>
                        </div>

                        <div>
                            <label>Mobile Number</label>
                            <input
                                type="tel"
                                value={phone}
                                onChange={(e) =>
                                    setPhone(e.target.value)
                                }
                                placeholder="Enter 10-digit mobile number"
                                maxLength="10"
                                required
                            />
                        </div>

                        <div>
                            <label>Address</label>
                            <input
                                type="text"
                                value={address}
                                onChange={(e) =>
                                    setAddress(e.target.value)
                                }
                                placeholder="Enter address"
                                required
                            />
                        </div>

                    </div>

                    <div className="contact-form-actions">

                        <button
                            type="submit"
                            disabled={saving}
                        >
                            {saving
                                ? "Saving..."
                                : editingId
                                    ? "Update Contact"
                                    : "Add Contact"}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                onClick={resetForm}
                            >
                                Cancel
                            </button>
                        )}

                    </div>

                </form>
            </div>

            <div className="contact-list-section">

                <h2>
                    All Contacts ({contacts.length})
                </h2>

                {loading ? (
                    <p>Loading contacts...</p>
                ) : contacts.length === 0 ? (

                    <div className="contact-empty">
                        <i className="fa-solid fa-phone-volume"></i>
                        <h3>No Contacts Available</h3>
                        <p>
                            Add an emergency contact using the form above.
                        </p>
                    </div>

                ) : (

                    <div className="contact-list">

                        {contacts.map((contact) => (

                            <div
                                className="contact-card"
                                key={contact._id}
                            >

                                <div className="contact-card-info">

                                    <h3>{contact.name}</h3>

                                    <p>
                                        <strong>Service:</strong>{" "}
                                        {contact.service}
                                    </p>

                                    <p>
                                        <strong>Phone:</strong>{" "}
                                        {contact.phone}
                                    </p>

                                    <p>
                                        <strong>Address:</strong>{" "}
                                        {contact.address}
                                    </p>

                                    <span
                                        className={`contact-status ${contact.status.toLowerCase()}`}
                                    >
                                        {contact.status}
                                    </span>

                                </div>

                                <div className="contact-card-actions">

                                    <button
                                        onClick={() =>
                                            handleEdit(contact)
                                        }
                                    >
                                        Edit
                                    </button>

                                    <button
                                        onClick={() =>
                                            toggleStatus(contact._id)
                                        }
                                    >
                                        {contact.status === "Published"
                                            ? "Unpublish"
                                            : "Publish"}
                                    </button>

                                    <button
                                        onClick={() =>
                                            handleDelete(contact._id)
                                        }
                                    >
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

export default ContactManagement;
