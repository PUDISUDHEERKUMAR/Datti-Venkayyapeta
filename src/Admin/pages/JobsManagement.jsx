import { useEffect, useMemo, useState } from "react";
import "./JobsManagement.css";

const API_URL = import.meta.env.VITE_API_URL || "https://datti-venkayyapeta.onrender.com";

const emptyForm = {
    title: "",
    company: "",
    location: "",
    salary: "",
    qualification: "",
    jobType: "Full Time",
    deadline: "",
    description: "",
    contact: ""
};

const summaryIcons = {
    Pending: "fa-hourglass-half",
    Approved: "fa-circle-check",
    Rejected: "fa-circle-xmark",
    "Admin Posted": "fa-bullhorn"
};

function JobsManagement() {
    const [jobs, setJobs] = useState([]);
    const [activeTab, setActiveTab] = useState("Pending");
    const [showForm, setShowForm] = useState(false);
    const [editingJob, setEditingJob] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [error, setError] = useState("");

    const tabs = ["Pending", "Approved", "Rejected", "Admin Posted"];

    // Authentication headers
    const getHeaders = () => {
        const token = sessionStorage.getItem("adminToken");

        if (!token) {
            throw new Error("Admin session expired. Please log in again.");
        }

        return {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        };
    };

    // API error handling
    const getErrorMessage = async (response) => {
        const data = await response.json().catch(() => ({}));

        return data.message || data.error || "Something went wrong.";
    };

    // Fetch all jobs
    const loadJobs = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                `${API_URL}/api/jobs/admin/all`,
                {
                    headers: getHeaders()
                }
            );

            if (!response.ok) {
                throw new Error(await getErrorMessage(response));
            }

            const data = await response.json();

            setJobs(Array.isArray(data) ? data : data.jobs || []);

        } catch (err) {
            setError(err.message || "Unable to load jobs.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadJobs();
    }, []);

    // Close modal with Escape key
    useEffect(() => {
        if (!showForm) return;
        const onKeyDown = (e) => {
            if (e.key === "Escape") closeForm();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [showForm]);

    // Filter jobs
    const filteredJobs = useMemo(() => {
        return jobs.filter((job) => {
            if (activeTab === "Admin Posted") {
                return job.source === "Admin";
            }

            return job.status === activeTab && job.source !== "Admin";
        });
    }, [jobs, activeTab]);

    // Tab counts
    const counts = {
        Pending: jobs.filter(
            (job) => job.status === "Pending" && job.source !== "Admin"
        ).length,

        Approved: jobs.filter(
            (job) => job.status === "Approved" && job.source !== "Admin"
        ).length,

        Rejected: jobs.filter(
            (job) => job.status === "Rejected" && job.source !== "Admin"
        ).length,

        "Admin Posted": jobs.filter(
            (job) => job.source === "Admin"
        ).length
    };

    // Add job form
    const openAddForm = () => {
        setEditingJob(null);
        setForm({ ...emptyForm });
        setShowForm(true);
        setError("");
    };

    // Edit job form
    const openEditForm = (job) => {
        setEditingJob(job);

        setForm({
            title: job.title || "",
            company: job.company || "",
            location: job.location || "",
            salary: job.salary || "",
            qualification: job.qualification || "",
            jobType: job.jobType || "Full Time",
            deadline: job.deadline || "",
            description: job.description || "",
            contact: job.contact || ""
        });

        setShowForm(true);
        setError("");
    };

    const closeForm = () => {
        setShowForm(false);
        setEditingJob(null);
        setForm({ ...emptyForm });
    };

    // Form input changes
    const handleChange = (e) => {
        setForm((previous) => ({
            ...previous,
            [e.target.name]: e.target.value
        }));
    };

    // Add or edit job
    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setSaving(true);
            setError("");

            const isEditing = Boolean(editingJob);

            const url = isEditing
                ? `${API_URL}/api/jobs/admin/${editingJob._id}`
                : `${API_URL}/api/jobs/admin`;

            const response = await fetch(url, {
                method: isEditing ? "PUT" : "POST",
                headers: getHeaders(),
                body: JSON.stringify(form)
            });

            if (!response.ok) {
                throw new Error(await getErrorMessage(response));
            }

            await loadJobs();

            if (!isEditing) {
                setActiveTab("Admin Posted");
            }

            closeForm();

            alert(
                isEditing
                    ? "Job updated successfully!"
                    : "Job published successfully!"
            );

        } catch (err) {
            setError(err.message || "Unable to save job.");
        } finally {
            setSaving(false);
        }
    };

    // Approve or reject job
    const updateStatus = async (id, status) => {
        try {
            setError("");

            const response = await fetch(
                `${API_URL}/api/jobs/admin/${id}/status`,
                {
                    method: "PATCH",
                    headers: getHeaders(),
                    body: JSON.stringify({ status })
                }
            );

            if (!response.ok) {
                throw new Error(await getErrorMessage(response));
            }

            await loadJobs();

        } catch (err) {
            setError(err.message || "Unable to update job status.");
        }
    };

    // Delete job permanently
    const deleteJob = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to permanently delete this job opportunity? This action cannot be undone."
        );

        if (!confirmed) return;

        try {
            setDeletingId(id);
            setError("");

            const response = await fetch(
                `${API_URL}/api/jobs/admin/${id}`,
                {
                    method: "DELETE",
                    headers: getHeaders()
                }
            );

            if (!response.ok) {
                throw new Error(await getErrorMessage(response));
            }

            // Remove deleted job immediately from UI
            setJobs((previous) =>
                previous.filter((job) => job._id !== id)
            );

        } catch (err) {
            setError(err.message || "Unable to delete job.");
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <section className="admin-content jobs-admin-page">
            {/* Header */}
            <div className="admin-page-header">
                <div className="admin-page-header-text">
                    <h1>Jobs & Opportunities</h1>
                    <p>Manage village job opportunities and community submissions.</p>
                </div>

                <button
                    type="button"
                    className="admin-btn admin-btn-primary jobs-add-btn"
                    onClick={openAddForm}
                >
                    <i className="fa-solid fa-plus" aria-hidden="true"></i>
                    <span>Add Job</span>
                </button>
            </div>

            {/* Error */}
            {error && (
                <div className="admin-error-banner" role="alert">
                    <i className="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
                    <span>{error}</span>
                </div>
            )}

            {/* Summary */}
            <div className="jobs-summary">
                {tabs.map((tab) => {
                    const slug = tab.toLowerCase().replace(/\s+/g, "-");
                    return (
                        <button
                            type="button"
                            className={`jobs-summary-card accent-${slug} ${
                                activeTab === tab ? "active" : ""
                            }`}
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                        >
                            <div className="jobs-summary-icon" aria-hidden="true">
                                <i className={`fa-solid ${summaryIcons[tab]}`}></i>
                            </div>
                            <div className="jobs-summary-meta">
                                <span>{tab}</span>
                                <strong>{counts[tab]}</strong>
                            </div>
                        </button>
                    );
                })}
            </div>

            {/* Main List Panel with Status Tabs */}
            <div className="admin-panel jobs-list-panel">
                <div className="jobs-tabs" role="tablist" aria-label="Job status filter">
                    {tabs.map((tab) => (
                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeTab === tab}
                            key={tab}
                            className={activeTab === tab ? "active" : ""}
                            onClick={() => setActiveTab(tab)}
                        >
                            <span>{tab}</span>
                            <span className="jobs-tab-count">{counts[tab]}</span>
                        </button>
                    ))}
                </div>

                <div className="jobs-admin-list">
                    {loading ? (
                        <div className="admin-empty-state">
                            <i className="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
                            <h3>Loading opportunities...</h3>
                        </div>
                    ) : filteredJobs.length === 0 ? (
                        <div className="admin-empty-state">
                            <i className="fa-solid fa-briefcase" aria-hidden="true"></i>
                            <h3>No {activeTab} Opportunities</h3>
                            <p>Opportunities in this section will appear here.</p>
                        </div>
                    ) : (
                        filteredJobs.map((job) => (
                            <article className="jobs-admin-card" key={job._id}>
                                <div className="jobs-card-top">
                                    <div className="jobs-card-heading">
                                        <h3>{job.title}</h3>
                                        <p className="jobs-card-company">
                                            <i className="fa-solid fa-building" aria-hidden="true"></i>
                                            <span>{job.company}</span>
                                            <span className="jobs-dot" aria-hidden="true">·</span>
                                            <i className="fa-solid fa-location-dot" aria-hidden="true"></i>
                                            <span>{job.location}</span>
                                        </p>
                                    </div>

                                    <span
                                        className={`admin-status-badge ${
                                            job.source === "Admin"
                                                ? "published"
                                                : (job.status || "pending").toLowerCase()
                                        }`}
                                    >
                                        {job.source === "Admin"
                                            ? "Admin Posted"
                                            : job.status}
                                    </span>
                                </div>

                                <div className="jobs-card-details">
                                    <span>
                                        <i className="fa-regular fa-clock" aria-hidden="true"></i>
                                        {job.jobType}
                                    </span>

                                    {job.salary && (
                                        <span>
                                            <i className="fa-solid fa-indian-rupee-sign" aria-hidden="true"></i>
                                            {job.salary}
                                        </span>
                                    )}

                                    {job.qualification && (
                                        <span>
                                            <i className="fa-solid fa-user-graduate" aria-hidden="true"></i>
                                            {job.qualification}
                                        </span>
                                    )}

                                    {job.deadline && (
                                        <span>
                                            <i className="fa-regular fa-calendar" aria-hidden="true"></i>
                                            Deadline: {job.deadline}
                                        </span>
                                    )}

                                    {job.contact && (
                                        <span>
                                            <i className="fa-solid fa-phone" aria-hidden="true"></i>
                                            {job.contact}
                                        </span>
                                    )}
                                </div>

                                {job.description && (
                                    <p className="jobs-card-description">
                                        {job.description}
                                    </p>
                                )}

                                {/* Actions */}
                                <div className="jobs-card-actions">
                                    {job.status === "Pending" && (
                                        <>
                                            <button
                                                type="button"
                                                className="admin-btn admin-btn-success-soft admin-btn-sm"
                                                onClick={() => updateStatus(job._id, "Approved")}
                                            >
                                                <i className="fa-solid fa-check" aria-hidden="true"></i>
                                                Approve
                                            </button>

                                            <button
                                                type="button"
                                                className="admin-btn admin-btn-gold admin-btn-sm"
                                                onClick={() => updateStatus(job._id, "Rejected")}
                                            >
                                                <i className="fa-solid fa-xmark" aria-hidden="true"></i>
                                                Reject
                                            </button>
                                        </>
                                    )}

                                    {job.status === "Rejected" && (
                                        <button
                                            type="button"
                                            className="admin-btn admin-btn-success-soft admin-btn-sm"
                                            onClick={() => updateStatus(job._id, "Approved")}
                                        >
                                            <i className="fa-solid fa-check" aria-hidden="true"></i>
                                            Approve
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        className="admin-btn admin-btn-secondary admin-btn-sm"
                                        onClick={() => openEditForm(job)}
                                    >
                                        <i className="fa-solid fa-pen" aria-hidden="true"></i>
                                        Edit
                                    </button>

                                    <button
                                        type="button"
                                        className="admin-btn admin-btn-danger-soft admin-btn-sm"
                                        onClick={() => deleteJob(job._id)}
                                        disabled={deletingId === job._id}
                                    >
                                        <i className="fa-solid fa-trash" aria-hidden="true"></i>
                                        {deletingId === job._id ? "Deleting..." : "Delete"}
                                    </button>
                                </div>
                            </article>
                        ))
                    )}
                </div>
            </div>

            {/* Add / Edit Modal */}
            {showForm && (
                <div
                    className="jobs-modal-overlay"
                    onClick={closeForm}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="jobs-modal-title"
                >
                    <div
                        className="jobs-modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="jobs-modal-header">
                            <div>
                                <h2 id="jobs-modal-title">
                                    {editingJob ? "Edit Opportunity" : "Add New Job"}
                                </h2>
                                <p>
                                    {editingJob
                                        ? "Update the opportunity details."
                                        : "Admin-created jobs are published directly."}
                                </p>
                            </div>

                            <button
                                type="button"
                                className="jobs-modal-close"
                                onClick={closeForm}
                                aria-label="Close form"
                            >
                                <i className="fa-solid fa-xmark" aria-hidden="true"></i>
                            </button>
                        </div>

                        <form className="jobs-modal-form" onSubmit={handleSubmit}>
                            <div className="jobs-modal-body">
                                <div className="jobs-modal-grid">
                                    <div className="admin-field jobs-modal-full">
                                        <label htmlFor="job-title">Job Title *</label>
                                        <input
                                            id="job-title"
                                            name="title"
                                            value={form.title}
                                            onChange={handleChange}
                                            placeholder="Enter job title"
                                            required
                                        />
                                    </div>

                                    <div className="admin-field">
                                        <label htmlFor="job-company">Company / Employer *</label>
                                        <input
                                            id="job-company"
                                            name="company"
                                            value={form.company}
                                            onChange={handleChange}
                                            placeholder="Enter company name"
                                            required
                                        />
                                    </div>

                                    <div className="admin-field">
                                        <label htmlFor="job-location">Job Location *</label>
                                        <input
                                            id="job-location"
                                            name="location"
                                            value={form.location}
                                            onChange={handleChange}
                                            placeholder="Enter job location"
                                            required
                                        />
                                    </div>

                                    <div className="admin-field">
                                        <label htmlFor="job-salary">Salary</label>
                                        <input
                                            id="job-salary"
                                            name="salary"
                                            value={form.salary}
                                            onChange={handleChange}
                                            placeholder="e.g. ₹15,000/month"
                                        />
                                    </div>

                                    <div className="admin-field">
                                        <label htmlFor="job-type">Job Type</label>
                                        <select
                                            id="job-type"
                                            name="jobType"
                                            value={form.jobType}
                                            onChange={handleChange}
                                        >
                                            <option>Full Time</option>
                                            <option>Part Time</option>
                                            <option>Work From Home</option>
                                            <option>Internship</option>
                                            <option>Contract</option>
                                        </select>
                                    </div>

                                    <div className="admin-field">
                                        <label htmlFor="job-qualification">Qualification</label>
                                        <input
                                            id="job-qualification"
                                            name="qualification"
                                            value={form.qualification}
                                            onChange={handleChange}
                                            placeholder="Required qualification"
                                        />
                                    </div>

                                    <div className="admin-field">
                                        <label htmlFor="job-deadline">Application Deadline</label>
                                        <input
                                            id="job-deadline"
                                            type="date"
                                            name="deadline"
                                            value={form.deadline}
                                            onChange={handleChange}
                                        />
                                    </div>

                                    <div className="admin-field jobs-modal-full">
                                        <label htmlFor="job-contact">Contact Number</label>
                                        <input
                                            id="job-contact"
                                            type="tel"
                                            name="contact"
                                            value={form.contact}
                                            onChange={handleChange}
                                            placeholder="Employer contact number"
                                        />
                                    </div>

                                    <div className="admin-field jobs-modal-full">
                                        <label htmlFor="job-description">Job Description</label>
                                        <textarea
                                            id="job-description"
                                            name="description"
                                            value={form.description}
                                            onChange={handleChange}
                                            rows="4"
                                            placeholder="Enter job description"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="jobs-modal-actions">
                                <button
                                    type="button"
                                    className="admin-btn admin-btn-secondary"
                                    onClick={closeForm}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="admin-btn admin-btn-primary"
                                    disabled={saving}
                                >
                                    <i
                                        className={`fa-solid ${editingJob ? "fa-check" : "fa-paper-plane"}`}
                                        aria-hidden="true"
                                    ></i>
                                    {saving
                                        ? "Saving..."
                                        : editingJob
                                            ? "Save Changes"
                                            : "Publish Job"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </section>
    );
}

export default JobsManagement;
