import { useEffect, useState } from "react";
import { logActivity } from "../../utils/activityLogger";
import "./gallerymanagement.css";

const API_URL = import.meta.env.VITE_API_URL || "https://datti-venkayyapeta.onrender.com";

function GalleryManagement() {
    const [photos, setPhotos] = useState([]);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [image, setImage] = useState("");
    const [imageFile, setImageFile] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const getHeaders = () => ({
        Authorization: `Bearer ${sessionStorage.getItem("adminToken")}`
    });

    const fetchPhotos = async () => {
        try {
            const response = await fetch(`${API_URL}/api/gallery/admin/all`, {
                headers: getHeaders()
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to load photos");
            }

            setPhotos(data.photos || []);
        } catch (error) {
            console.error("Gallery loading error:", error);
            alert(error.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPhotos();
    }, []);

    const resetForm = () => {
        setTitle("");
        setDescription("");
        setImage("");
        setImageFile(null);
        setEditingId(null);

        const fileInput = document.getElementById("gallery-image-input");
        if (fileInput) fileInput.value = "";
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            alert("Please select a valid image.");
            e.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            alert("Please select an image smaller than 5 MB.");
            e.target.value = "";
            return;
        }

        setImageFile(file);
        setImage(URL.createObjectURL(file));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!title.trim() || (!image && !imageFile)) {
            alert("Please enter a title and select a photo.");
            return;
        }

        setSaving(true);

        try {
            const formData = new FormData();
            formData.append("title", title.trim());
            formData.append("description", description.trim());

            if (imageFile) {
                formData.append("image", imageFile);
            }

            const url = editingId
                ? `${API_URL}/api/gallery/admin/${editingId}`
                : `${API_URL}/api/gallery/admin`;

            const response = await fetch(url, {
                method: editingId ? "PUT" : "POST",
                headers: getHeaders(),
                body: formData
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to save photo");
            }

            logActivity(
                editingId ? "Gallery Photo Updated" : "Gallery Photo Added",
                title.trim()
            );

            alert(editingId ? "Photo updated successfully!" : "Photo uploaded successfully!");

            resetForm();
            await fetchPhotos();
        } catch (error) {
            console.error("Gallery save error:", error);
            alert(error.message);
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (photo) => {
        setTitle(photo.title);
        setDescription(photo.description || "");
        setImage(photo.imageUrl);
        setImageFile(null);
        setEditingId(photo._id);

        const fileInput = document.getElementById("gallery-image-input");
        if (fileInput) fileInput.value = "";

        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleDelete = async (id) => {
        const photo = photos.find((item) => item._id === id);

        if (!window.confirm("Are you sure you want to delete this photo?")) {
            return;
        }

        try {
            const response = await fetch(`${API_URL}/api/gallery/admin/${id}`, {
                method: "DELETE",
                headers: getHeaders()
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to delete photo");
            }

            logActivity("Gallery Photo Deleted", photo.title);

            if (editingId === id) resetForm();

            await fetchPhotos();
            alert("Photo deleted successfully!");
        } catch (error) {
            console.error("Gallery delete error:", error);
            alert(error.message);
        }
    };

    const toggleStatus = async (id) => {
        const photo = photos.find((item) => item._id === id);

        try {
            const response = await fetch(
                `${API_URL}/api/gallery/admin/${id}/status`,
                {
                    method: "PATCH",
                    headers: getHeaders()
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to update status");
            }

            logActivity(
                data.photo.status === "Published"
                    ? "Gallery Photo Published"
                    : "Gallery Photo Unpublished",
                photo.title
            );

            await fetchPhotos();
        } catch (error) {
            console.error("Gallery status error:", error);
            alert(error.message);
        }
    };

    return (
        <section className="admin-content gallery-management-page">
            <div className="admin-page-header">
                <div className="admin-page-header-text">
                    <h1>Gallery Management</h1>
                    <p>Upload, organize, and showcase photographs of our village.</p>
                </div>
            </div>

            <div className="admin-panel gallery-form-section">
                <div className="admin-panel-header">
                    <h2>{editingId ? "Edit Photo" : "Upload New Photo"}</h2>
                    {editingId && (
                        <span className="admin-status-badge draft">Editing</span>
                    )}
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="gallery-form-grid">
                        <div className="admin-field">
                            <label htmlFor="gallery-title">Photo Title</label>
                            <input
                                id="gallery-title"
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Enter photo title"
                                required
                            />
                        </div>

                        <div className="admin-field">
                            <label htmlFor="gallery-image-input">
                                Upload Photo <span className="gallery-field-hint">(max 5 MB)</span>
                            </label>
                            <input
                                id="gallery-image-input"
                                type="file"
                                accept="image/*"
                                onChange={handleImageChange}
                            />
                        </div>

                        <div className="admin-field gallery-full-row">
                            <label htmlFor="gallery-description">Description</label>
                            <textarea
                                id="gallery-description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Enter photo description"
                                rows="3"
                            />
                        </div>
                    </div>

                    {image && (
                        <div className="gallery-preview">
                            <div className="gallery-preview-frame">
                                <img src={image} alt="Gallery preview" />
                            </div>
                            <p className="gallery-preview-label">Selected photo preview</p>
                        </div>
                    )}

                    <div className="gallery-form-actions">
                        <button
                            type="submit"
                            className="admin-btn admin-btn-primary"
                            disabled={saving}
                        >
                            <i
                                className={`fa-solid ${editingId ? "fa-check" : "fa-upload"}`}
                                aria-hidden="true"
                            ></i>
                            {saving
                                ? "Saving..."
                                : editingId
                                    ? "Update Photo"
                                    : "Add Photo"}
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

            <div className="admin-panel gallery-list-section">
                <div className="admin-panel-header">
                    <h2>All Photos</h2>
                    <span className="admin-count-pill">{photos.length}</span>
                </div>

                {loading ? (
                    <div className="admin-empty-state">
                        <i className="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
                        <h3>Loading photos...</h3>
                    </div>
                ) : photos.length === 0 ? (
                    <div className="admin-empty-state">
                        <i className="fa-solid fa-images" aria-hidden="true"></i>
                        <h3>No Photos Available</h3>
                        <p>Upload a village photo using the form above to get started.</p>
                    </div>
                ) : (
                    <div className="gallery-admin-grid">
                        {photos.map((photo) => (
                            <article className="gallery-admin-card" key={photo._id}>
                                <div className="gallery-admin-media">
                                    <img src={photo.imageUrl} alt={photo.title} />
                                </div>

                                <div className="gallery-admin-info">
                                    <div className="gallery-admin-top">
                                        <h3>{photo.title}</h3>
                                        <span
                                            className={`admin-status-badge ${(photo.status || "draft").toLowerCase()}`}
                                        >
                                            {photo.status}
                                        </span>
                                    </div>

                                    {photo.description && (
                                        <p className="gallery-admin-description">
                                            {photo.description}
                                        </p>
                                    )}

                                    <div className="gallery-card-actions">
                                        <button
                                            type="button"
                                            className="admin-btn admin-btn-secondary admin-btn-sm"
                                            onClick={() => handleEdit(photo)}
                                        >
                                            <i className="fa-solid fa-pen" aria-hidden="true"></i>
                                            Edit
                                        </button>

                                        <button
                                            type="button"
                                            className={`admin-btn admin-btn-sm ${
                                                photo.status === "Published"
                                                    ? "admin-btn-gold"
                                                    : "admin-btn-success-soft"
                                            }`}
                                            onClick={() => toggleStatus(photo._id)}
                                        >
                                            <i
                                                className={`fa-solid ${
                                                    photo.status === "Published"
                                                        ? "fa-eye-slash"
                                                        : "fa-globe"
                                                }`}
                                                aria-hidden="true"
                                            ></i>
                                            {photo.status === "Published"
                                                ? "Unpublish"
                                                : "Publish"}
                                        </button>

                                        <button
                                            type="button"
                                            className="admin-btn admin-btn-danger-soft admin-btn-sm"
                                            onClick={() => handleDelete(photo._id)}
                                        >
                                            <i className="fa-solid fa-trash" aria-hidden="true"></i>
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}

export default GalleryManagement;
