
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
        <div className="news-management">

            <div className="news-page-header">
                <div>
                    <h1>Village News</h1>
                    <p>Manage village news and announcements.</p>
                </div>
            </div>

            <form className="news-form" onSubmit={handleSubmit}>
                <h2>{editingId ? "Edit News" : "Add New News"}</h2>

                <input
                    type="text"
                    placeholder="Enter news title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                />

                <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    required
                >
                    <option value="">Select Category</option>

                    {categories.map((cat) => (
                        <option key={cat} value={cat}>
                            {cat}
                        </option>
                    ))}
                </select>

                <textarea
                    placeholder="Write news description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                />

                <div className="news-form-actions">
                    <button type="submit">
                        {editingId ? "Update News" : "Add News"}
                    </button>

                    {editingId && (
                        <button type="button" onClick={resetForm}>
                            Cancel
                        </button>
                    )}
                </div>
            </form>

            <div className="news-list">
                <h2>All News ({news.length})</h2>

                <div className="news-category-filter">
                    <select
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

                {loading ? (
                    <p>Loading news...</p>
                ) : error ? (
                    <p>{error}</p>
                ) : filteredNews.length === 0 ? (
                    <p>No news found in this category.</p>
                ) : (
                    filteredNews.map((item) => (
                        <div className="news-item" key={item._id}>
                            <div>
                                <h3>{item.title}</h3>
                                <p>{item.category}</p>
                                <p>{item.description}</p>
                                <span>{item.status}</span>
                            </div>

                            <div className="news-actions">
                                <button onClick={() => handleEdit(item)}>
                                    Edit
                                </button>

                                <button onClick={() => toggleStatus(item._id)}>
                                    {item.status === "Published"
                                        ? "Unpublish"
                                        : "Publish"}
                                </button>

                                <button onClick={() => handleDelete(item._id)}>
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}

export default NewsManagement;
