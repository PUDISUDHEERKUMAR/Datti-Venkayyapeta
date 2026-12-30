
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
        <section className="jobs-admin-page">

            {/* Header */}
            <div className="jobs-admin-header">
                <div>
                    <h1>Jobs & Opportunities</h1>
                    <p>
                        Manage village job opportunities and submissions.
                    </p>
                </div>

                <button
                    className="jobs-add-btn"
                    onClick={openAddForm}
                >
                    <i className="fa-solid fa-plus"></i>
                    Add Job
                </button>
            </div>

            {/* Error */}
            {error && (
                <div className="jobs-error-message" role="alert">
                    {error}
                </div>
            )}

            {/* Summary */}
            <div className="jobs-summary">
                {tabs.map((tab) => (
                    <div className="jobs-summary-card" key={tab}>
                        <span>{tab}</span>
                        <strong>{counts[tab]}</strong>
                    </div>
                ))}
            </div>

            {/* Tabs */}
            <div className="jobs-tabs">
                {tabs.map((tab) => (
                    <button
                        key={tab}
                        className={activeTab === tab ? "active" : ""}
                        onClick={() => setActiveTab(tab)}
                    >
                        {tab}
                        <span>{counts[tab]}</span>
                    </button>
                ))}
            </div>

            {/* Job List */}
            <div className="jobs-admin-list">

                {loading ? (
                    <div className="jobs-admin-empty">
                        <h3>Loading opportunities...</h3>
                    </div>

                ) : filteredJobs.length === 0 ? (
                    <div className="jobs-admin-empty">
                        <i className="fa-solid fa-briefcase"></i>
                        <h3>No {activeTab} Opportunities</h3>
                        <p>
                            Opportunities in this section will appear here.
                        </p>
                    </div>

                ) : (
                    filteredJobs.map((job) => (
                        <article
                            className="jobs-admin-card"
                            key={job._id}
                        >

                            <div className="jobs-card-top">
                                <div>
                                    <h3>{job.title}</h3>
                                    <p>
                                        {job.company} · {job.location}
                                    </p>
                                </div>

                                <span
                                    className={`job-status ${(job.status || "").toLowerCase()}`}
                                >
                                    {job.source === "Admin"
                                        ? "Admin Posted"
                                        : job.status}
                                </span>
                            </div>

                            <div className="jobs-card-details">

                                <span>
                                    <i className="fa-solid fa-clock"></i>
                                    {job.jobType}
                                </span>

                                {job.salary && (
                                    <span>
                                        <i className="fa-solid fa-indian-rupee-sign"></i>
                                        {job.salary}
                                    </span>
                                )}

                                {job.deadline && (
                                    <span>
                                        <i className="fa-solid fa-calendar"></i>
                                        Deadline: {job.deadline}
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
                                            className="job-approve-btn"
                                            onClick={() =>
                                                updateStatus(job._id, "Approved")
                                            }
                                        >
                                            <i className="fa-solid fa-check"></i>
                                            Approve
                                        </button>

                                        <button
                                            className="job-reject-btn"
                                            onClick={() =>
                                                updateStatus(job._id, "Rejected")
                                            }
                                        >
                                            <i className="fa-solid fa-xmark"></i>
                                            Reject
                                        </button>
                                    </>
                                )}

                                {job.status === "Rejected" && (
                                    <button
                                        className="job-approve-btn"
                                        onClick={() =>
                                            updateStatus(job._id, "Approved")
                                        }
                                    >
                                        <i className="fa-solid fa-check"></i>
                                        Approve
                                    </button>
                                )}

                                <button
                                    className="job-edit-btn"
                                    onClick={() => openEditForm(job)}
                                >
                                    <i className="fa-solid fa-pen"></i>
                                    Edit
                                </button>

                                <button
                                    className="job-delete-btn"
                                    onClick={() => deleteJob(job._id)}
                                    disabled={deletingId === job._id}
                                >
                                    <i className="fa-solid fa-trash"></i>
                                    {deletingId === job._id
                                        ? "Deleting..."
                                        : "Delete"}
                                </button>

                            </div>
                        </article>
                    ))
                )}

            </div>

            {/* Add / Edit Modal */}
            {showForm && (
                <div
                    className="jobs-modal-overlay"
                    onClick={closeForm}
                >
                    <div
                        className="jobs-modal"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <div className="jobs-modal-header">
                            <div>
                                <h2>
                                    {editingJob
                                        ? "Edit Opportunity"
                                        : "Add New Job"}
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
                                <i className="fa-solid fa-xmark"></i>
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>

                            <label>Job Title *</label>
                            <input
                                name="title"
                                value={form.title}
                                onChange={handleChange}
                                placeholder="Enter job title"
                                required
                            />

                            <label>Company / Employer *</label>
                            <input
                                name="company"
                                value={form.company}
                                onChange={handleChange}
                                placeholder="Enter company name"
                                required
                            />

                            <label>Job Location *</label>
                            <input
                                name="location"
                                value={form.location}
                                onChange={handleChange}
                                placeholder="Enter job location"
                                required
                            />

                            <div className="jobs-form-row">
                                <div>
                                    <label>Salary</label>
                                    <input
                                        name="salary"
                                        value={form.salary}
                                        onChange={handleChange}
                                        placeholder="e.g. ₹15,000/month"
                                    />
                                </div>

                                <div>
                                    <label>Job Type</label>
                                    <select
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
                            </div>

                            <label>Qualification</label>
                            <input
                                name="qualification"
                                value={form.qualification}
                                onChange={handleChange}
                                placeholder="Required qualification"
                            />

                            <label>Application Deadline</label>
                            <input
                                type="date"
                                name="deadline"
                                value={form.deadline}
                                onChange={handleChange}
                            />

                            <label>Contact Number</label>
                            <input
                                type="tel"
                                name="contact"
                                value={form.contact}
                                onChange={handleChange}
                                placeholder="Employer contact number"
                            />

                            <label>Job Description</label>
                            <textarea
                                name="description"
                                value={form.description}
                                onChange={handleChange}
                                rows="4"
                                placeholder="Enter job description"
                            />

                            <div className="jobs-modal-actions">

                                <button
                                    type="button"
                                    className="jobs-cancel-btn"
                                    onClick={closeForm}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="jobs-save-btn"
                                    disabled={saving}
                                >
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
