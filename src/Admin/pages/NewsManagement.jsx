import { useEffect, useState } from "react";
import { logActivity } from "../../utils/activityLogger";
import "./newsmanagement.css";

const API_URL = import.meta.env.VITE_API_URL || "https://datti-venkayyapeta.onrender.com";

const categories = [
    "Village Updates",
    "Agriculture & Farmers",
    "Education",
    "Health & Medical",
    "Government Schemes",
    "Jobs & Employment",
    "Village Events & Culture",
    "Infrastructure & Development",
    "Emergency Alerts"
];

function NewsManagement() {
    const [news, setNews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [title, setTitle] = useState("");
    const [category, setCategory] = useState("");
    const [description, setDescription] = useState("");
    const [editingId, setEditingId] = useState(null);
    const [filterCategory, setFilterCategory] = useState("All");

    const getAuthHeaders = () => {
        const token = sessionStorage.getItem("adminToken");

        return {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        };
    };

    async function loadNews() {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                `${API_URL}/api/village-news/admin/all`,
                { headers: getAuthHeaders() }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Failed to load news");
            }

            setNews(data.news || []);

        } catch (err) {
            console.error("Load news error:", err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadNews();
    }, []);

    function resetForm() {
        setTitle("");
        setCategory("");
        setDescription("");
        setEditingId(null);
    }

    async function handleSubmit(e) {
        e.preventDefault();

        try {
            setError("");

            const isEditing = Boolean(editingId);

            const response = await fetch(
                isEditing
                    ? `${API_URL}/api/village-news/admin/${editingId}`
                    : `${API_URL}/api/village-news/admin`,
                {
                    method: isEditing ? "PUT" : "POST",
                    headers: getAuthHeaders(),
                    body: JSON.stringify({
                        title,
                        category,
                        description
                    })
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to save news");
            }

            logActivity(
                isEditing ? "News Updated" : "News Added",
                title
            );

            resetForm();
            await loadNews();

        } catch (err) {
            console.error("Save news error:", err);
            setError(err.message);
        }
    }

    function handleEdit(item) {
        setTitle(item.title);
        setCategory(item.category);
        setDescription(item.description);
        setEditingId(item._id);

        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    async function handleDelete(id) {
        const item = news.find((item) => item._id === id);

        if (!window.confirm("Are you sure you want to delete this news?")) {
            return;
        }

        try {
            const response = await fetch(
                `${API_URL}/api/village-news/admin/${id}`,
                {
                    method: "DELETE",
                    headers: getAuthHeaders()
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to delete news");
            }

            logActivity("News Deleted", item?.title || "Village News");

            if (editingId === id) {
                resetForm();
            }

            await loadNews();

        } catch (err) {
            console.error("Delete news error:", err);
            setError(err.message);
        }
    }

    async function toggleStatus(id) {
        const item = news.find((item) => item._id === id);

        if (!item) return;

        const newStatus =
            item.status === "Published" ? "Draft" : "Published";

        try {
            const response = await fetch(
                `${API_URL}/api/village-news/admin/${id}/status`,
                {
                    method: "PATCH",
                    headers: getAuthHeaders(),
                    body: JSON.stringify({ status: newStatus })
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to update status");
            }

            logActivity(
                newStatus === "Published"
                    ? "News Published"
                    : "News Unpublished",
                item.title
            );

            await loadNews();

        } catch (err) {
            console.error("News status error:", err);
            setError(err.message);
        }
    }

    const filteredNews = filterCategory === "All"
        ? news
        : news.filter((item) => item.category === filterCategory);

    return (
        <section className="admin-content news-management">
            <div className="admin-page-header">
                <div className="admin-page-header-text">
                    <h1>Village News</h1>
                    <p>Manage village news, notices, and community announcements.</p>
                </div>
            </div>

            {error && (
                <div className="admin-error-banner" role="alert">
                    <i className="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
                    <span>{error}</span>
                </div>
            )}

            <form className="admin-panel news-form" onSubmit={handleSubmit}>
                <div className="admin-panel-header">
                    <h2>{editingId ? "Edit News" : "Add New News"}</h2>
                    {editingId && (
                        <span className="admin-status-badge draft">Editing</span>
                    )}
                </div>

                <div className="news-form-grid">
                    <div className="admin-field">
                        <label htmlFor="news-title">News Title</label>
                        <input
                            id="news-title"
                            type="text"
                            placeholder="Enter news title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            required
                        />
                    </div>

                    <div className="admin-field">
                        <label htmlFor="news-category">Category</label>
                        <select
                            id="news-category"
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            required
                        >
                            <option value="">Select category</option>
                            {categories.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="admin-field news-full-row">
                        <label htmlFor="news-description">Description</label>
                        <textarea
                            id="news-description"
                            placeholder="Write news description"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            rows="4"
                            required
                        />
                    </div>
                </div>

                <div className="news-form-actions">
                    <button type="submit" className="admin-btn admin-btn-primary">
                        <i
                            className={`fa-solid ${editingId ? "fa-check" : "fa-plus"}`}
                            aria-hidden="true"
                        ></i>
                        {editingId ? "Update News" : "Add News"}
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

            <div className="admin-panel news-list-panel">
                <div className="admin-panel-header news-list-header">
                    <div className="news-list-title-group">
                        <h2>All News</h2>
                        <span className="admin-count-pill">
                            {filteredNews.length}
                            {filterCategory !== "All" ? ` / ${news.length}` : ""}
                        </span>
                    </div>

                    <div className="news-category-filter">
                        <label htmlFor="news-filter-select">Filter:</label>
                        <select
                            id="news-filter-select"
                            value={filterCategory}
                            onChange={(e) => setFilterCategory(e.target.value)}
                        >
                            <option value="All">All Categories</option>
                            {categories.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {loading ? (
                    <div className="admin-empty-state">
                        <i className="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
                        <h3>Loading news...</h3>
                    </div>
                ) : filteredNews.length === 0 ? (
                    <div className="admin-empty-state">
                        <i className="fa-solid fa-newspaper" aria-hidden="true"></i>
                        <h3>No News Found</h3>
                        <p>
                            {filterCategory === "All"
                                ? "Add a village news article using the form above."
                                : `No news items found in "${filterCategory}".`}
                        </p>
                    </div>
                ) : (
                    <div className="news-list-items">
                        {filteredNews.map((item) => (
                            <article className="news-item" key={item._id}>
                                <div className="news-item-top">
                                    <div className="news-item-heading">
                                        <h3>{item.title}</h3>
                                        <span className="news-category-tag">
                                            <i className="fa-solid fa-tag" aria-hidden="true"></i>
                                            {item.category}
                                        </span>
                                    </div>

                                    <span
                                        className={`admin-status-badge ${(item.status || "draft").toLowerCase()}`}
                                    >
                                        {item.status}
                                    </span>
                                </div>

                                <p className="news-item-description">
                                    {item.description}
                                </p>

                                <div className="news-actions">
                                    <button
                                        type="button"
                                        className="admin-btn admin-btn-secondary admin-btn-sm"
                                        onClick={() => handleEdit(item)}
                                    >
                                        <i className="fa-solid fa-pen" aria-hidden="true"></i>
                                        Edit
                                    </button>

                                    <button
                                        type="button"
                                        className={`admin-btn admin-btn-sm ${
                                            item.status === "Published"
                                                ? "admin-btn-gold"
                                                : "admin-btn-success-soft"
                                        }`}
                                        onClick={() => toggleStatus(item._id)}
                                    >
                                        <i
                                            className={`fa-solid ${
                                                item.status === "Published"
                                                    ? "fa-eye-slash"
                                                    : "fa-globe"
                                            }`}
                                            aria-hidden="true"
                                        ></i>
                                        {item.status === "Published"
                                            ? "Unpublish"
                                            : "Publish"}
                                    </button>

                                    <button
                                        type="button"
                                        className="admin-btn admin-btn-danger-soft admin-btn-sm"
                                        onClick={() => handleDelete(item._id)}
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

export default NewsManagement;
