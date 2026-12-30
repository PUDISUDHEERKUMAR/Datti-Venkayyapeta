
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
        <section className="admin-content">

            <div className="admin-welcome">
                <h1>Gallery Management</h1>
                <p>Manage and showcase photographs of our village.</p>
            </div>

            <div className="gallery-form-section">

                <h2>{editingId ? "Edit Photo" : "Upload New Photo"}</h2>

                <form onSubmit={handleSubmit}>

                    <div className="gallery-form-grid">

                        <div>
                            <label>Photo Title</label>
                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Enter photo title"
                                required
                            />
                        </div>

                        <div>
                            <label>Upload Photo</label>
                            <input
                                id="gallery-image-input"
                                type="file"
                                accept="image/*"
                                onChange={handleImageChange}
                            />
                        </div>

                        <div className="gallery-description">
                            <label>Description</label>
                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Enter photo description"
                                rows="3"
                            />
                        </div>

                    </div>

                    {image && (
                        <div className="gallery-preview">
                            <img src={image} alt="Gallery preview" />
                        </div>
                    )}

                    <div className="gallery-form-actions">
                        <button type="submit" disabled={saving}>
                            {saving
                                ? "Saving..."
                                : editingId
                                    ? "Update Photo"
                                    : "Add Photo"}
                        </button>

                        {editingId && (
                            <button type="button" onClick={resetForm}>
                                Cancel
                            </button>
                        )}
                    </div>

                </form>
            </div>

            <div className="gallery-list-section">

                <h2>All Photos ({photos.length})</h2>

                {loading ? (
                    <p>Loading photos...</p>
                ) : photos.length === 0 ? (

                    <div className="gallery-empty">
                        <i className="fa-solid fa-images"></i>
                        <h3>No Photos Available</h3>
                        <p>Upload a village photo to get started.</p>
                    </div>

                ) : (

                    <div className="gallery-admin-grid">

                        {photos.map((photo) => (

                            <div className="gallery-admin-card" key={photo._id}>

                                <img src={photo.imageUrl} alt={photo.title} />

                                <div className="gallery-admin-info">
                                    <h3>{photo.title}</h3>
                                    <p>{photo.description}</p>

                                    <span className={`gallery-status ${photo.status.toLowerCase()}`}>
                                        {photo.status}
                                    </span>

                                    <div className="gallery-card-actions">
                                        <button onClick={() => handleEdit(photo)}>
                                            Edit
                                        </button>

                                        <button onClick={() => toggleStatus(photo._id)}>
                                            {photo.status === "Published"
                                                ? "Unpublish"
                                                : "Publish"}
                                        </button>

                                        <button onClick={() => handleDelete(photo._id)}>
                                            Delete
                                        </button>
                                    </div>
                                </div>

                            </div>

                        ))}

                    </div>

                )}

            </div>

        </section>
    );
}

export default GalleryManagement;
