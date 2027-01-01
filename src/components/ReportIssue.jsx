import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Header from "./header";
import Navbar from "./Navbar";
import Footer from "./footer";
import BackButton from "./BackButton";
import "./ReportIssue.css";

const API_URL =
    import.meta.env.VITE_API_URL || "https://datti-venkayyapeta.onrender.com";

const ISSUE_CATEGORIES = [
    "Roads and transportation",
    "Drainage and sanitation",
    "Drinking water",
    "Street lights",
    "Electricity",
    "Public facilities",
    "Waste management",
    "Other"
];

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

function ReportIssue() {
    const [title, setTitle] = useState("");
    const [category, setCategory] = useState("");
    const [location, setLocation] = useState("");
    const [description, setDescription] = useState("");
    const [photoFile, setPhotoFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState("");

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [submittedRef, setSubmittedRef] = useState("");

    const fileInputRef = useRef(null);

    // Clean up blob preview URLs to prevent memory leaks.
    useEffect(() => {
        return () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
        };
    }, [previewUrl]);

    const clearPhoto = () => {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setPhotoFile(null);
        setPreviewUrl("");
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const handlePhotoChange = (e) => {
        setError("");
        const file = e.target.files?.[0];

        if (!file) {
            clearPhoto();
            return;
        }

        if (!ALLOWED_TYPES.includes(file.type.toLowerCase())) {
            setError("Unsupported file format. Please upload a JPG, PNG, or WebP photograph.");
            e.target.value = "";
            clearPhoto();
            return;
        }

        if (file.size > MAX_FILE_SIZE) {
            setError("Photograph is too large. Maximum allowed size is 5 MB.");
            e.target.value = "";
            clearPhoto();
            return;
        }

        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setPhotoFile(file);
        setPreviewUrl(URL.createObjectURL(file));
    };

    const resetForm = () => {
        setTitle("");
        setCategory("");
        setLocation("");
        setDescription("");
        clearPhoto();
        setError("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSubmittedRef("");

        const trimmedTitle = title.trim();
        const trimmedLocation = location.trim();
        const trimmedDescription = description.trim();

        if (trimmedTitle.length < 3) {
            setError("Please enter an issue title (at least 3 characters).");
            return;
        }

        if (!ISSUE_CATEGORIES.includes(category)) {
            setError("Please select an issue category.");
            return;
        }

        if (trimmedLocation.length < 2) {
            setError("Please enter the village location or area.");
            return;
        }

        if (trimmedDescription.length < 10) {
            setError("Please provide a detailed description (at least 10 characters).");
            return;
        }

        setSubmitting(true);

        try {
            const formData = new FormData();
            formData.append("title", trimmedTitle);
            formData.append("category", category);
            formData.append("location", trimmedLocation);
            formData.append("description", trimmedDescription);

            if (photoFile) {
                formData.append("photo", photoFile);
            }

            const response = await fetch(`${API_URL}/api/issues`, {
                method: "POST",
                body: formData
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to submit your report. Please try again."
                );
            }

            setSubmittedRef(data.referenceId || "Submitted");
            resetForm();
            window.scrollTo({ top: 0, behavior: "smooth" });
        } catch (err) {
            setError(err.message || "Unable to connect to the server. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <>
            <div className="site-header">
                <Header />
                <Navbar />
            </div>

            <main className="report-issue-page">
                <div className="report-issue-container">
                    <div style={{ marginBottom: "18px" }}>
                        <BackButton fallback="/" />
                    </div>
                    <div className="report-issue-header">
                        <span className="report-privacy-pill">
                            <i className="fa-solid fa-shield-halved" aria-hidden="true"></i>
                            <span>Private &amp; Confidential Submission</span>
                        </span>
                        <h1>Report a Village Issue</h1>
                        <p>
                            Help keep Datti Venkayyapeta clean, safe, and well-maintained.
                            Submit details of any local problem along with a photograph for review by village administrators.
                        </p>
                    </div>

                    {submittedRef ? (
                        <div className="report-success-card" role="status">
                            <div className="report-success-icon" aria-hidden="true">
                                <i className="fa-solid fa-circle-check"></i>
                            </div>
                            <h2>Thank You! Issue Submitted</h2>
                            <p>
                                Your report has been securely submitted and will only be reviewed by authorized village administrators. Photographs are never shown publicly.
                            </p>
                            {submittedRef !== "Submitted" && (
                                <div className="report-ref-box">
                                    <span>Reference ID</span>
                                    <strong>{submittedRef}</strong>
                                </div>
                            )}
                            <div className="report-success-actions">
                                <button
                                    type="button"
                                    className="report-btn-primary"
                                    onClick={() => setSubmittedRef("")}
                                >
                                    <i className="fa-solid fa-plus" aria-hidden="true"></i>
                                    <span>Report Another Issue</span>
                                </button>
                                <Link to="/" className="report-btn-secondary">
                                    <i className="fa-solid fa-house" aria-hidden="true"></i>
                                    <span>Back to Home</span>
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <div className="report-form-card">
                            <div className="report-privacy-note">
                                <i className="fa-solid fa-lock" aria-hidden="true"></i>
                                <p>
                                    <strong>Your privacy is protected.</strong> Reported issues and uploaded photographs are stored privately and are never displayed in the public gallery or homepage. No personal contact details are required.
                                </p>
                            </div>

                            {error && (
                                <div className="report-error-banner" role="alert">
                                    <i className="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
                                    <span>{error}</span>
                                </div>
                            )}

                            <form onSubmit={handleSubmit} className="report-form" noValidate>
                                <div className="report-form-grid">
                                    <div className="report-field">
                                        <label htmlFor="issue-title">
                                            Issue Title <span className="req">*</span>
                                        </label>
                                        <input
                                            id="issue-title"
                                            type="text"
                                            value={title}
                                            onChange={(e) => setTitle(e.target.value)}
                                            placeholder="e.g. Broken streetlight near main temple"
                                            maxLength={140}
                                            required
                                            disabled={submitting}
                                        />
                                    </div>

                                    <div className="report-field">
                                        <label htmlFor="issue-category">
                                            Issue Category <span className="req">*</span>
                                        </label>
                                        <select
                                            id="issue-category"
                                            value={category}
                                            onChange={(e) => setCategory(e.target.value)}
                                            required
                                            disabled={submitting}
                                        >
                                            <option value="">Select category</option>
                                            {ISSUE_CATEGORIES.map((cat) => (
                                                <option key={cat} value={cat}>
                                                    {cat}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="report-field report-full-row">
                                        <label htmlFor="issue-location">
                                            Village Location / Area <span className="req">*</span>
                                        </label>
                                        <input
                                            id="issue-location"
                                            type="text"
                                            value={location}
                                            onChange={(e) => setLocation(e.target.value)}
                                            placeholder="e.g. Ward 3, near Primary School road"
                                            maxLength={200}
                                            required
                                            disabled={submitting}
                                        />
                                    </div>

                                    <div className="report-field report-full-row">
                                        <label htmlFor="issue-description">
                                            Detailed Description <span className="req">*</span>
                                        </label>
                                        <textarea
                                            id="issue-description"
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            placeholder="Describe what happened, how long it has been an issue, and any helpful landmark details..."
                                            rows="5"
                                            maxLength={2000}
                                            required
                                            disabled={submitting}
                                        />
                                        <small className="report-field-hint">
                                            {description.length} / 2000 characters
                                        </small>
                                    </div>

                                    <div className="report-field report-full-row">
                                        <label htmlFor="issue-photo">
                                            Photograph Upload{" "}
                                            <span className="opt">(Optional · JPG, PNG, WebP · max 5 MB)</span>
                                        </label>
                                        <input
                                            ref={fileInputRef}
                                            id="issue-photo"
                                            type="file"
                                            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                                            onChange={handlePhotoChange}
                                            disabled={submitting}
                                        />

                                        {previewUrl && (
                                            <div className="report-preview-box">
                                                <div className="report-preview-frame">
                                                    <img
                                                        src={previewUrl}
                                                        alt="Selected issue preview"
                                                    />
                                                </div>
                                                <div className="report-preview-meta">
                                                    <p className="report-preview-name">
                                                        {photoFile?.name || "Selected photograph"}
                                                    </p>
                                                    <small>
                                                        {photoFile
                                                            ? `${(photoFile.size / (1024 * 1024)).toFixed(2)} MB`
                                                            : ""}
                                                    </small>
                                                    <button
                                                        type="button"
                                                        className="report-remove-photo"
                                                        onClick={clearPhoto}
                                                        disabled={submitting}
                                                    >
                                                        <i className="fa-solid fa-trash" aria-hidden="true"></i>
                                                        <span>Remove Photo</span>
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="report-form-actions">
                                    <button
                                        type="submit"
                                        className="report-btn-primary"
                                        disabled={submitting}
                                    >
                                        <i
                                            className={`fa-solid ${
                                                submitting ? "fa-spinner fa-spin" : "fa-paper-plane"
                                            }`}
                                            aria-hidden="true"
                                        ></i>
                                        <span>{submitting ? "Submitting..." : "Submit Issue Report"}</span>
                                    </button>

                                    <Link to="/" className="report-btn-secondary">
                                        Cancel
                                    </Link>
                                </div>
                            </form>
                        </div>
                    )}
                </div>
            </main>

            <Footer />
        </>
    );
}

export default ReportIssue;
