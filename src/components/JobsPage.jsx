
import { useEffect, useState } from "react";
import "./JobsPage.css";

const API_URL = import.meta.env.VITE_API_URL || "https://datti-venkayyapeta.onrender.com";

const emptyForm = {
    title: "",
    company: "",
    location: "",
    salary: "",
    qualification: "",
    skills: "",
    jobType: "",
    description: "",
    deadline: "",
    posterName: "",
    posterPhone: ""
};

function JobsPage() {
    const [showForm, setShowForm] = useState(false);
    const [message, setMessage] = useState("");
    const [jobs, setJobs] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Fetch approved jobs
    const loadJobs = async () => {
        try {
            setLoading(true);

            const response = await fetch(`${API_URL}/api/jobs`);

            if (!response.ok) {
                throw new Error("Unable to load opportunities.");
            }

            const data = await response.json();

            setJobs(Array.isArray(data) ? data : data.jobs || []);

        } catch (error) {
            console.error("Jobs loading error:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadJobs();
    }, []);

    // Handle form inputs
    const handleChange = (e) => {
        setForm((previous) => ({
            ...previous,
            [e.target.name]: e.target.value
        }));
    };

    // Submit job for admin approval
    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setSubmitting(true);
            setMessage("");

            const response = await fetch(`${API_URL}/api/jobs`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(form)
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    data.error ||
                    "Unable to submit your opportunity."
                );
            }

            setMessage(
                "Thank you! Your job opportunity has been submitted successfully. It will appear after admin approval."
            );

            setForm({ ...emptyForm });

        } catch (error) {
            setMessage(
                error.message || "Something went wrong. Please try again."
            );
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="jobs-page">

            {/* Page Header */}
            <div className="jobs-header">

                <h1>Jobs & Opportunities</h1>

                <p>
                    Discover job opportunities and help our village
                    community grow.
                </p>

                <button
                    onClick={() => {
                        setShowForm(!showForm);
                        setMessage("");
                    }}
                >
                    {showForm ? "View Jobs" : "Post an Opportunity"}
                </button>

            </div>

            {/* Job Submission Form */}
            {showForm ? (

                <section className="job-form-section">

                    <h2>Post an Opportunity</h2>

                    <p>
                        Share a job vacancy with the people of
                        Datti Venkayyapeta.
                    </p>

                    <div className="job-approval-note">
                        <strong>Important:</strong>
                        All public submissions will be reviewed
                        by an administrator before publication.
                    </div>

                    <form onSubmit={handleSubmit}>

                        <h3>Job Details</h3>

                        <input
                            type="text"
                            name="title"
                            value={form.title}
                            onChange={handleChange}
                            placeholder="Job Title *"
                            required
                        />

                        <input
                            type="text"
                            name="company"
                            value={form.company}
                            onChange={handleChange}
                            placeholder="Company / Employer Name *"
                            required
                        />

                        <input
                            type="text"
                            name="location"
                            value={form.location}
                            onChange={handleChange}
                            placeholder="Job Location *"
                            required
                        />

                        <input
                            type="text"
                            name="salary"
                            value={form.salary}
                            onChange={handleChange}
                            placeholder="Salary / Expected Pay (Optional)"
                        />

                        <input
                            type="text"
                            name="qualification"
                            value={form.qualification}
                            onChange={handleChange}
                            placeholder="Qualification Required"
                        />

                        <input
                            type="text"
                            name="skills"
                            value={form.skills}
                            onChange={handleChange}
                            placeholder="Required Skills"
                        />

                        <select
                            name="jobType"
                            value={form.jobType}
                            onChange={handleChange}
                            required
                        >
                            <option value="" disabled>
                                Select Job Type *
                            </option>
                            <option value="Full Time">Full Time</option>
                            <option value="Part Time">Part Time</option>
                            <option value="Work From Home">
                                Work From Home
                            </option>
                            <option value="Internship">Internship</option>
                            <option value="Contract">Contract</option>
                        </select>

                        <textarea
                            name="description"
                            value={form.description}
                            onChange={handleChange}
                            placeholder="Job Description *"
                            rows="5"
                            required
                        />

                        <label>Application Deadline</label>

                        <input
                            type="date"
                            name="deadline"
                            value={form.deadline}
                            onChange={handleChange}
                        />

                        <h3>Contact Details</h3>

                        <input
                            type="text"
                            name="posterName"
                            value={form.posterName}
                            onChange={handleChange}
                            placeholder="Your Name *"
                            required
                        />

                        <input
                            type="tel"
                            name="posterPhone"
                            value={form.posterPhone}
                            onChange={handleChange}
                            placeholder="Your Mobile Number *"
                            pattern="[0-9]{10}"
                            maxLength="10"
                            required
                        />

                        <button type="submit" disabled={submitting}>
                            {submitting
                                ? "Submitting..."
                                : "Submit for Approval"}
                        </button>

                    </form>

                    {message && (
                        <p className="job-form-message" role="status">
                            {message}
                        </p>
                    )}

                </section>

            ) : (

                /* Available Opportunities */
                <section className="job-list-section">

                    <h2>Available Opportunities</h2>

                    {loading ? (

                        <p>Loading opportunities...</p>

                    ) : jobs.length === 0 ? (

                        <p>
                            No approved job opportunities available
                            at the moment.
                        </p>

                    ) : (

                        <div className="jobs-public-list">

                            {jobs.map((job) => (

                                <article
                                    className="jobs-public-card"
                                    key={job._id}
                                >

                                    <h3>{job.title}</h3>

                                    <p className="job-company">
                                        {job.company} · {job.location}
                                    </p>

                                    {job.jobType && (
                                        <span className="job-type-badge">
                                            {job.jobType}
                                        </span>
                                    )}

                                    {job.salary && (
                                        <p>
                                            <span className="job-detail-label">
                                                Salary:
                                            </span>{" "}
                                            {job.salary}
                                        </p>
                                    )}

                                    {job.qualification && (
                                        <p>
                                            <span className="job-detail-label">
                                                Qualification:
                                            </span>{" "}
                                            {job.qualification}
                                        </p>
                                    )}

                                    {job.description && (
                                        <p className="job-description">
                                            {job.description}
                                        </p>
                                    )}

                                    {job.deadline && (
                                        <p>
                                            <span className="job-detail-label">
                                                Deadline:
                                            </span>{" "}
                                            {job.deadline}
                                        </p>
                                    )}

                                    {(job.contact || job.posterPhone) && (
                                        <p className="job-contact">
                                            Contact:{" "}
                                            {job.contact || job.posterPhone}
                                        </p>
                                    )}

                                </article>

                            ))}

                        </div>

                    )}

                </section>

            )}

        </div>
    );
}

export default JobsPage;
