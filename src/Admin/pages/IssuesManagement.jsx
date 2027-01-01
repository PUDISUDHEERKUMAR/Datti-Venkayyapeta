import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { logActivity } from "../../utils/activityLogger";
import "./issuesmanagement.css";

const API_URL =
    import.meta.env.VITE_API_URL || "https://datti-venkayyapeta.onrender.com";

const STATUS_TABS = ["All", "Pending", "Under Review", "Resolved"];

function formatDate(value) {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });
}

function getStatusBadgeClass(status) {
    if (status === "Resolved") return "published";
    if (status === "Under Review") return "pending";
    return "draft";
}

// Loads a private issue photograph strictly via authenticated fetch -> Blob URL.
// Never uses public image URLs or exposes Cloudinary credentials/signatures.
function PrivateIssueImage({ issueId, alt, className, onUnauthorized }) {
    const [blobUrl, setBlobUrl] = useState("");
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let active = true;
        let createdUrl = "";

        const loadPrivateImage = async () => {
            try {
                setLoading(true);
                setFailed(false);

                const token = sessionStorage.getItem("adminToken");
                const response = await fetch(
                    `${API_URL}/api/issues/admin/${issueId}/image`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        },
                        cache: "no-store"
                    }
                );

                if (response.status === 401) {
                    onUnauthorized();
                    return;
                }

                if (!response.ok) {
                    throw new Error("Image unavailable");
                }

                const blob = await response.blob();
                createdUrl = URL.createObjectURL(blob);

                if (active) {
                    setBlobUrl(createdUrl);
                } else {
                    URL.revokeObjectURL(createdUrl);
                }
            } catch {
                if (active) {
                    setFailed(true);
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        loadPrivateImage();

        return () => {
            active = false;
            if (createdUrl) URL.revokeObjectURL(createdUrl);
        };
    }, [issueId, onUnauthorized]);

    if (loading) {
        return (
            <div className="issue-img-state">
                <i className="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
                <span>Loading photo...</span>
            </div>
        );
    }

    if (failed || !blobUrl) {
        return (
            <div className="issue-img-state error">
                <i className="fa-solid fa-image-slash" aria-hidden="true"></i>
                <span>Photo unavailable</span>
            </div>
        );
    }

    return <img src={blobUrl} alt={alt} className={className} />;
}

function IssuesManagement() {
    const navigate = useNavigate();

    const [issues, setIssues] = useState([]);
    const [summary, setSummary] = useState({
        total: 0,
        pending: 0,
        underReview: 0,
        resolved: 0
    });

    const [activeFilter, setActiveFilter] = useState("All");
    const [searchQuery, setSearchQuery] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const [selectedIssue, setSelectedIssue] = useState(null);
    const [noteDraft, setNoteDraft] = useState("");
    const [busyId, setBusyId] = useState(null);
    const [modalSaving, setModalSaving] = useState(false);

    const handleUnauthorized = useCallback(() => {
        sessionStorage.removeItem("adminLoggedIn");
        sessionStorage.removeItem("adminToken");
        sessionStorage.removeItem("adminUser");
        navigate("/admin/login", { replace: true });
    }, [navigate]);

    const getAuthHeaders = (includeJson = false) => {
        const headers = {
            Authorization: `Bearer ${sessionStorage.getItem("adminToken")}`
        };
        if (includeJson) headers["Content-Type"] = "application/json";
        return headers;
    };

    const loadIssues = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(`${API_URL}/api/issues/admin/all`, {
                headers: getAuthHeaders()
            });

            if (response.status === 401) {
                handleUnauthorized();
                return;
            }

            const data = await response.json().catch(() => ({}));

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to load village issues.");
            }

            setIssues(data.issues || []);
            if (data.summary) {
                setSummary(data.summary);
            }
        } catch (err) {
            setError(err.message || "Unable to load village issues.");
        } finally {
            setLoading(false);
        }
    }, [handleUnauthorized]);

    useEffect(() => {
        loadIssues();
    }, [loadIssues]);

    useEffect(() => {
        if (!selectedIssue) return;
        const onKeyDown = (e) => {
            if (e.key === "Escape") closeDetailModal();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [selectedIssue]);

    const filteredIssues = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();

        return issues.filter((issue) => {
            const matchesStatus =
                activeFilter === "All" || issue.status === activeFilter;

            if (!matchesStatus) return false;
            if (!q) return true;

            return (
                (issue.title || "").toLowerCase().includes(q) ||
                (issue.category || "").toLowerCase().includes(q) ||
                (issue.location || "").toLowerCase().includes(q) ||
                (issue.description || "").toLowerCase().includes(q)
            );
        });
    }, [issues, activeFilter, searchQuery]);

    const openDetailModal = (issue) => {
        setSelectedIssue(issue);
        setNoteDraft(issue.resolutionNote || "");
        setError("");
    };

    const closeDetailModal = () => {
        setSelectedIssue(null);
        setNoteDraft("");
    };

    const applyIssueUpdate = (updatedIssue) => {
        setIssues((prev) => {
            const next = prev.map((item) =>
                item.id === updatedIssue.id ? updatedIssue : item
            );
            setSummary({
                total: next.length,
                pending: next.filter((i) => i.status === "Pending").length,
                underReview: next.filter((i) => i.status === "Under Review").length,
                resolved: next.filter((i) => i.status === "Resolved").length
            });
            return next;
        });

        setSelectedIssue((prev) =>
            prev && prev.id === updatedIssue.id ? updatedIssue : prev
        );
    };

    const updateIssue = async (issue, { status, resolutionNote }, fromModal = false) => {
        if (fromModal) {
            setModalSaving(true);
        } else {
            setBusyId(issue.id);
        }

        setError("");
        setSuccessMessage("");

        try {
            const body = {};
            if (status !== undefined) body.status = status;
            if (resolutionNote !== undefined) body.resolutionNote = resolutionNote;

            const response = await fetch(
                `${API_URL}/api/issues/admin/${issue.id}/status`,
                {
                    method: "PATCH",
                    headers: getAuthHeaders(true),
                    body: JSON.stringify(body)
                }
            );

            if (response.status === 401) {
                handleUnauthorized();
                return;
            }

            const data = await response.json().catch(() => ({}));

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to update issue.");
            }

            applyIssueUpdate(data.issue);

            if (status) {
                logActivity(`Issue Marked ${status}`, data.issue.title);
                setSuccessMessage(`Issue "${data.issue.title}" marked as ${status}.`);
            } else {
                logActivity("Issue Resolution Note Updated", data.issue.title);
                setSuccessMessage(`Resolution note saved for "${data.issue.title}".`);
            }
        } catch (err) {
            setError(err.message || "Unable to update issue.");
        } finally {
            setBusyId(null);
            setModalSaving(false);
        }
    };

    const handleDelete = async (issue) => {
        const confirmed = window.confirm(
            issue.imageDeleteFailed
                ? `Retry deleting "${issue.title}" and removing its private photograph from storage?`
                : `Permanently delete issue "${issue.title}" and its private photograph? This cannot be undone.`
        );

        if (!confirmed) return;

        setBusyId(issue.id);
        setError("");
        setSuccessMessage("");

        try {
            const response = await fetch(`${API_URL}/api/issues/admin/${issue.id}`, {
                method: "DELETE",
                headers: getAuthHeaders()
            });

            if (response.status === 401) {
                handleUnauthorized();
                return;
            }

            const data = await response.json().catch(() => ({}));

            if (!response.ok || !data.success) {
                if (data.code === "IMAGE_DELETE_FAILED") {
                    // Refresh issue state so the Retry Delete warning appears clearly.
                    await loadIssues();
                }
                throw new Error(data.message || "Unable to delete issue.");
            }

            logActivity("Village Issue Deleted", issue.title);
            setSuccessMessage(data.message || "Issue deleted successfully.");

            setIssues((prev) => {
                const next = prev.filter((item) => item.id !== issue.id);
                setSummary({
                    total: next.length,
                    pending: next.filter((i) => i.status === "Pending").length,
                    underReview: next.filter((i) => i.status === "Under Review").length,
                    resolved: next.filter((i) => i.status === "Resolved").length
                });
                return next;
            });

            if (selectedIssue?.id === issue.id) {
                closeDetailModal();
            }
        } catch (err) {
            setError(err.message || "Unable to delete issue.");
        } finally {
            setBusyId(null);
        }
    };

    return (
        <section className="admin-content issues-admin-page">
            <div className="admin-page-header">
                <div className="admin-page-header-text">
                    <h1>Village Issues</h1>
                    <p>
                        Review resident-reported problems, inspect private photographs, and track resolutions.
                    </p>
                </div>
                <span className="issues-private-pill">
                    <i className="fa-solid fa-lock" aria-hidden="true"></i>
                    <span>Private Admin Access</span>
                </span>
            </div>

            {error && (
                <div className="admin-error-banner" role="alert">
                    <i className="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
                    <span>{error}</span>
                </div>
            )}

            {successMessage && (
                <div className="issues-success-banner" role="status">
                    <i className="fa-solid fa-circle-check" aria-hidden="true"></i>
                    <span>{successMessage}</span>
                </div>
            )}

            {/* Summary Metrics */}
            <div className="issues-summary">
                <button
                    type="button"
                    className={`issues-summary-card accent-slate ${activeFilter === "All" ? "active" : ""}`}
                    onClick={() => setActiveFilter("All")}
                >
                    <div className="issues-summary-icon" aria-hidden="true">
                        <i className="fa-solid fa-clipboard-list"></i>
                    </div>
                    <div>
                        <span>Total Issues</span>
                        <strong>{loading ? "—" : summary.total}</strong>
                    </div>
                </button>

                <button
                    type="button"
                    className={`issues-summary-card accent-gold ${activeFilter === "Pending" ? "active" : ""}`}
                    onClick={() => setActiveFilter("Pending")}
                >
                    <div className="issues-summary-icon" aria-hidden="true">
                        <i className="fa-solid fa-hourglass-half"></i>
                    </div>
                    <div>
                        <span>Pending Issues</span>
                        <strong>{loading ? "—" : summary.pending}</strong>
                    </div>
                </button>

                <button
                    type="button"
                    className={`issues-summary-card accent-forest ${activeFilter === "Under Review" ? "active" : ""}`}
                    onClick={() => setActiveFilter("Under Review")}
                >
                    <div className="issues-summary-icon" aria-hidden="true">
                        <i className="fa-solid fa-magnifying-glass"></i>
                    </div>
                    <div>
                        <span>Under Review</span>
                        <strong>{loading ? "—" : summary.underReview}</strong>
                    </div>
                </button>

                <button
                    type="button"
                    className={`issues-summary-card accent-green ${activeFilter === "Resolved" ? "active" : ""}`}
                    onClick={() => setActiveFilter("Resolved")}
                >
                    <div className="issues-summary-icon" aria-hidden="true">
                        <i className="fa-solid fa-circle-check"></i>
                    </div>
                    <div>
                        <span>Resolved Issues</span>
                        <strong>{loading ? "—" : summary.resolved}</strong>
                    </div>
                </button>
            </div>

            {/* Filter & Search Panel */}
            <div className="admin-panel">
                <div className="issues-toolbar">
                    <div className="issues-tabs" role="tablist" aria-label="Issue status filter">
                        {STATUS_TABS.map((tab) => {
                            const count =
                                tab === "All"
                                    ? summary.total
                                    : tab === "Pending"
                                        ? summary.pending
                                        : tab === "Under Review"
                                            ? summary.underReview
                                            : summary.resolved;

                            return (
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={activeFilter === tab}
                                    key={tab}
                                    className={activeFilter === tab ? "active" : ""}
                                    onClick={() => setActiveFilter(tab)}
                                >
                                    <span>{tab}</span>
                                    <span className="issues-tab-count">{count}</span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="issues-search-wrap">
                        <i className="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
                        <input
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search title, area, or category..."
                            aria-label="Search village issues"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                className="issues-search-clear"
                                onClick={() => setSearchQuery("")}
                                aria-label="Clear search"
                            >
                                <i className="fa-solid fa-xmark" aria-hidden="true"></i>
                            </button>
                        )}
                    </div>
                </div>

                {loading ? (
                    <div className="admin-empty-state">
                        <i className="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
                        <h3>Loading village issues...</h3>
                    </div>
                ) : filteredIssues.length === 0 ? (
                    <div className="admin-empty-state">
                        <i className="fa-solid fa-inbox" aria-hidden="true"></i>
                        <h3>No Issues Found</h3>
                        <p>
                            {searchQuery
                                ? "No reported issues match your current search query."
                                : activeFilter === "All"
                                    ? "Resident-submitted village issues will appear here privately."
                                    : `There are currently no issues marked "${activeFilter}".`}
                        </p>
                    </div>
                ) : (
                    <div className="issues-list">
                        {filteredIssues.map((issue) => {
                            const isBusy = busyId === issue.id;

                            return (
                                <article className="issue-card" key={issue.id}>
                                    <div
                                        className={`issue-card-media ${issue.hasImage ? "clickable" : ""}`}
                                        onClick={() => openDetailModal(issue)}
                                        role="button"
                                        tabIndex={0}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter" || e.key === " ") {
                                                e.preventDefault();
                                                openDetailModal(issue);
                                            }
                                        }}
                                        aria-label={`View details for ${issue.title}`}
                                    >
                                        {issue.hasImage ? (
                                            <PrivateIssueImage
                                                issueId={issue.id}
                                                alt={`Private report photo for ${issue.title}`}
                                                className="issue-card-photo"
                                                onUnauthorized={handleUnauthorized}
                                            />
                                        ) : (
                                            <div className="issue-img-state" aria-hidden="true">
                                                <i className="fa-regular fa-image"></i>
                                                <span>No Photo</span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="issue-card-body">
                                        <div className="issue-card-top">
                                            <div className="issue-card-heading">
                                                <h3>{issue.title}</h3>
                                                <div className="issue-card-meta">
                                                    <span>
                                                        <i className="fa-solid fa-tag" aria-hidden="true"></i>
                                                        {issue.category}
                                                    </span>
                                                    <span>
                                                        <i className="fa-solid fa-location-dot" aria-hidden="true"></i>
                                                        {issue.location}
                                                    </span>
                                                    <span>
                                                        <i className="fa-regular fa-calendar" aria-hidden="true"></i>
                                                        {formatDate(issue.createdAt)}
                                                    </span>
                                                </div>
                                            </div>

                                            <span
                                                className={`admin-status-badge ${getStatusBadgeClass(issue.status)}`}
                                            >
                                                {issue.status}
                                            </span>
                                        </div>

                                        <p className="issue-card-description">
                                            {issue.description}
                                        </p>

                                        {issue.resolutionNote && (
                                            <div className="issue-note-preview">
                                                <i className="fa-solid fa-note-sticky" aria-hidden="true"></i>
                                                <div>
                                                    <strong>Resolution Note:</strong>{" "}
                                                    {issue.resolutionNote}
                                                </div>
                                            </div>
                                        )}

                                        {issue.imageDeleteFailed && (
                                            <div className="issue-delete-warning">
                                                <i className="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
                                                <span>
                                                    Previous private photo deletion failed. Click Retry Delete to clean up safely.
                                                </span>
                                            </div>
                                        )}

                                        <div className="issue-card-actions">
                                            <button
                                                type="button"
                                                className="admin-btn admin-btn-secondary admin-btn-sm"
                                                onClick={() => openDetailModal(issue)}
                                            >
                                                <i className="fa-solid fa-eye" aria-hidden="true"></i>
                                                View / Note
                                            </button>

                                            {issue.status === "Pending" && (
                                                <button
                                                    type="button"
                                                    className="admin-btn admin-btn-gold admin-btn-sm"
                                                    disabled={isBusy}
                                                    onClick={() =>
                                                        updateIssue(issue, { status: "Under Review" })
                                                    }
                                                >
                                                    <i className="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
                                                    Under Review
                                                </button>
                                            )}

                                            {issue.status !== "Resolved" && (
                                                <button
                                                    type="button"
                                                    className="admin-btn admin-btn-success-soft admin-btn-sm"
                                                    disabled={isBusy}
                                                    onClick={() => openDetailModal(issue)}
                                                >
                                                    <i className="fa-solid fa-circle-check" aria-hidden="true"></i>
                                                    Resolve
                                                </button>
                                            )}

                                            <button
                                                type="button"
                                                className="admin-btn admin-btn-danger-soft admin-btn-sm"
                                                disabled={isBusy}
                                                onClick={() => handleDelete(issue)}
                                            >
                                                <i className="fa-solid fa-trash" aria-hidden="true"></i>
                                                {isBusy
                                                    ? "Deleting..."
                                                    : issue.imageDeleteFailed
                                                        ? "Retry Delete"
                                                        : "Delete"}
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Detail & Resolution Modal */}
            {selectedIssue && (
                <div
                    className="issue-modal-overlay"
                    onClick={closeDetailModal}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="issue-modal-title"
                >
                    <div
                        className="issue-modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="issue-modal-header">
                            <div className="issue-modal-header-text">
                                <div className="issue-modal-badges">
                                    <span
                                        className={`admin-status-badge ${getStatusBadgeClass(
                                            selectedIssue.status
                                        )}`}
                                    >
                                        {selectedIssue.status}
                                    </span>
                                    <span className="issues-private-mini">
                                        <i className="fa-solid fa-lock" aria-hidden="true"></i>
                                        Private
                                    </span>
                                </div>
                                <h2 id="issue-modal-title">{selectedIssue.title}</h2>
                            </div>

                            <button
                                type="button"
                                className="issue-modal-close"
                                onClick={closeDetailModal}
                                aria-label="Close issue details"
                            >
                                <i className="fa-solid fa-xmark" aria-hidden="true"></i>
                            </button>
                        </div>

                        <div className="issue-modal-body">
                            {selectedIssue.hasImage && (
                                <div className="issue-modal-media">
                                    <PrivateIssueImage
                                        issueId={selectedIssue.id}
                                        alt={`Private photo for ${selectedIssue.title}`}
                                        className="issue-modal-photo"
                                        onUnauthorized={handleUnauthorized}
                                    />
                                </div>
                            )}

                            <div className="issue-modal-meta-grid">
                                <div>
                                    <span>Category</span>
                                    <strong>{selectedIssue.category}</strong>
                                </div>
                                <div>
                                    <span>Location / Area</span>
                                    <strong>{selectedIssue.location}</strong>
                                </div>
                                <div>
                                    <span>Submitted On</span>
                                    <strong>{formatDate(selectedIssue.createdAt)}</strong>
                                </div>
                                <div>
                                    <span>Resolved On</span>
                                    <strong>
                                        {selectedIssue.resolvedAt
                                            ? formatDate(selectedIssue.resolvedAt)
                                            : "Not yet resolved"}
                                    </strong>
                                </div>
                            </div>

                            <div className="issue-modal-section">
                                <h3>Description</h3>
                                <p>{selectedIssue.description}</p>
                            </div>

                            <div className="admin-field issue-modal-section">
                                <label htmlFor="issue-resolution-note">Resolution Note</label>
                                <textarea
                                    id="issue-resolution-note"
                                    rows="4"
                                    maxLength={1500}
                                    value={noteDraft}
                                    onChange={(e) => setNoteDraft(e.target.value)}
                                    placeholder="Record actions taken, assigned worker, or resolution details..."
                                    disabled={modalSaving}
                                />
                            </div>
                        </div>

                        <div className="issue-modal-actions">
                            <button
                                type="button"
                                className="admin-btn admin-btn-secondary"
                                disabled={modalSaving}
                                onClick={() =>
                                    updateIssue(
                                        selectedIssue,
                                        { resolutionNote: noteDraft },
                                        true
                                    )
                                }
                            >
                                <i className="fa-solid fa-floppy-disk" aria-hidden="true"></i>
                                Save Note
                            </button>

                            {selectedIssue.status === "Pending" && (
                                <button
                                    type="button"
                                    className="admin-btn admin-btn-gold"
                                    disabled={modalSaving}
                                    onClick={() =>
                                        updateIssue(
                                            selectedIssue,
                                            {
                                                status: "Under Review",
                                                resolutionNote: noteDraft
                                            },
                                            true
                                        )
                                    }
                                >
                                    <i className="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
                                    Mark Under Review
                                </button>
                            )}

                            {selectedIssue.status !== "Resolved" && (
                                <button
                                    type="button"
                                    className="admin-btn admin-btn-primary"
                                    disabled={modalSaving}
                                    onClick={() =>
                                        updateIssue(
                                            selectedIssue,
                                            {
                                                status: "Resolved",
                                                resolutionNote: noteDraft
                                            },
                                            true
                                        )
                                    }
                                >
                                    <i className="fa-solid fa-circle-check" aria-hidden="true"></i>
                                    {modalSaving ? "Saving..." : "Mark Resolved"}
                                </button>
                            )}

                            <button
                                type="button"
                                className="admin-btn admin-btn-danger-soft"
                                disabled={modalSaving || busyId === selectedIssue.id}
                                onClick={() => handleDelete(selectedIssue)}
                            >
                                <i className="fa-solid fa-trash" aria-hidden="true"></i>
                                {selectedIssue.imageDeleteFailed ? "Retry Delete" : "Delete"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}

export default IssuesManagement;
