import { useEffect, useState } from "react";
import { logActivity } from "../../utils/activityLogger";
import "./studentmanagement.css";

const API_URL = import.meta.env.VITE_API_URL || "https://datti-venkayyapeta.onrender.com";

function StudentManagement() {
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);

    const [name, setName] = useState("");
    const [achievement, setAchievement] = useState("");
    const [category, setCategory] = useState("");
    const [date, setDate] = useState("");
    const [description, setDescription] = useState("");
    const [photo, setPhoto] = useState("");
    const [photoFile, setPhotoFile] = useState(null);
    const [removePhoto, setRemovePhoto] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [saving, setSaving] = useState(false);

    const getHeaders = () => ({
        Authorization: `Bearer ${sessionStorage.getItem("adminToken")}`
    });

    // Load students from MongoDB
    const loadStudents = async () => {
        try {
            const response = await fetch(`${API_URL}/api/students/admin/all`, {
                headers: getHeaders()
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to load students");
            }

            setStudents(data.students || []);
        } catch (error) {
            console.error("Unable to load students:", error);
            alert(error.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadStudents();
    }, []);

    const resetForm = () => {
        setName("");
        setAchievement("");
        setCategory("");
        setDate("");
        setDescription("");
        setPhoto("");
        setPhotoFile(null);
        setRemovePhoto(false);
        setEditingId(null);

        const fileInput = document.getElementById("student-photo-input");
        if (fileInput) fileInput.value = "";
    };

    const handlePhotoChange = (e) => {
        const file = e.target.files[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            alert("Please select a valid image.");
            e.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            alert("Please select a photo smaller than 5 MB.");
            e.target.value = "";
            return;
        }

        setPhotoFile(file);
        setPhoto(URL.createObjectURL(file));
        setRemovePhoto(false);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (
            !name.trim() ||
            !achievement.trim() ||
            !category ||
            !date ||
            !description.trim()
        ) {
            alert("Please fill in all required fields.");
            return;
        }

        setSaving(true);

        try {
            const formData = new FormData();

            formData.append("name", name.trim());
            formData.append("achievement", achievement.trim());
            formData.append("category", category);
            formData.append("date", date);
            formData.append("description", description.trim());

            if (photoFile) {
                formData.append("photo", photoFile);
            }

            if (removePhoto) {
                formData.append("removePhoto", "true");
            }

            const url = editingId
                ? `${API_URL}/api/students/admin/${editingId}`
                : `${API_URL}/api/students/admin`;

            const response = await fetch(url, {
                method: editingId ? "PUT" : "POST",
                headers: getHeaders(),
                body: formData
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to save achievement");
            }

            const studentData = data.student;

            if (editingId) {
                logActivity(
                    "Student Achievement Updated",
                    `${studentData.name} - ${studentData.achievement}`
                );
                alert("Achievement updated successfully.");
            } else {
                logActivity(
                    "Student Achievement Added",
                    `${studentData.name} - ${studentData.achievement}`
                );
                alert("Achievement added successfully.");
            }

            resetForm();
            await loadStudents();

        } catch (error) {
            console.error("Student save error:", error);
            alert(error.message);
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (student) => {
        setName(student.name);
        setAchievement(student.achievement);
        setCategory(student.category);
        setDate(student.date);
        setDescription(student.description);
        setPhoto(student.photoUrl || "");
        setPhotoFile(null);
        setRemovePhoto(false);
        setEditingId(student._id);

        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleDelete = async (id) => {
        const student = students.find((item) => item._id === id);

        if (!student) return;

        if (!window.confirm("Are you sure you want to delete this achievement?")) {
            return;
        }

        try {
            const response = await fetch(
                `${API_URL}/api/students/admin/${id}`,
                {
                    method: "DELETE",
                    headers: getHeaders()
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to delete achievement");
            }

            logActivity(
                "Student Achievement Deleted",
                `${student.name} - ${student.achievement}`
            );

            if (editingId === id) {
                resetForm();
            }

            await loadStudents();
            alert("Achievement deleted successfully.");

        } catch (error) {
            console.error("Student delete error:", error);
            alert(error.message);
        }
    };

    const toggleStatus = async (id) => {
        const student = students.find((item) => item._id === id);

        if (!student) return;

        const newStatus =
            student.status === "Published" ? "Draft" : "Published";

        try {
            const response = await fetch(
                `${API_URL}/api/students/admin/${id}/status`,
                {
                    method: "PATCH",
                    headers: {
                        ...getHeaders(),
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ status: newStatus })
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to update status");
            }

            logActivity(
                newStatus === "Published"
                    ? "Student Achievement Published"
                    : "Student Achievement Unpublished",
                `${student.name} - ${student.achievement}`
            );

            await loadStudents();

        } catch (error) {
            console.error("Student status error:", error);
            alert(error.message);
        }
    };

    return (
        <section className="admin-content student-management-page">
            <div className="admin-page-header">
                <div className="admin-page-header-text">
                    <h1>Student Achievements</h1>
                    <p>Manage and showcase the achievements of our village students.</p>
                </div>
            </div>

            <div className="admin-panel student-form-section">
                <div className="admin-panel-header">
                    <h2>
                        {editingId ? "Edit Achievement" : "Add Student Achievement"}
                    </h2>
                    {editingId && (
                        <span className="admin-status-badge draft">Editing</span>
                    )}
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="student-form-grid">
                        <div className="admin-field">
                            <label htmlFor="student-name">Student Name</label>
                            <input
                                id="student-name"
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Enter student name"
                                required
                            />
                        </div>

                        <div className="admin-field">
                            <label htmlFor="student-achievement">Achievement Title</label>
                            <input
                                id="student-achievement"
                                type="text"
                                value={achievement}
                                onChange={(e) => setAchievement(e.target.value)}
                                placeholder="Enter achievement"
                                required
                            />
                        </div>

                        <div className="admin-field">
                            <label htmlFor="student-category">Category</label>
                            <select
                                id="student-category"
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                required
                            >
                                <option value="">Select category</option>
                                <option value="Education">Education</option>
                                <option value="Sports">Sports</option>
                                <option value="Government Job">Government Job</option>
                                <option value="Competitive Exams">Competitive Exams</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>

                        <div className="admin-field">
                            <label htmlFor="student-date">Achievement Date</label>
                            <input
                                id="student-date"
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                required
                            />
                        </div>

                        <div className="admin-field student-full-row">
                            <label htmlFor="student-description">Description</label>
                            <textarea
                                id="student-description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Describe the student's achievement"
                                rows="4"
                                required
                            />
                        </div>

                        <div className="admin-field student-full-row">
                            <label htmlFor="student-photo-input">
                                Student Photo <span className="student-field-hint">(Optional · max 5 MB)</span>
                            </label>
                            <input
                                id="student-photo-input"
                                type="file"
                                accept="image/*"
                                onChange={handlePhotoChange}
                            />

                            {photo && (
                                <div className="student-photo-preview-container">
                                    <div className="student-photo-preview-frame">
                                        <img
                                            src={photo}
                                            alt="Student Preview"
                                            className="student-photo-preview"
                                        />
                                    </div>

                                    <div className="student-photo-preview-meta">
                                        <p>Photo preview</p>
                                        <button
                                            type="button"
                                            className="admin-btn admin-btn-danger-soft admin-btn-sm"
                                            onClick={() => {
                                                setPhoto("");
                                                setPhotoFile(null);
                                                setRemovePhoto(true);
                                                const fileInput = document.getElementById("student-photo-input");
                                                if (fileInput) fileInput.value = "";
                                            }}
                                        >
                                            <i className="fa-solid fa-trash" aria-hidden="true"></i>
                                            Remove Photo
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="student-form-actions">
                        <button
                            type="submit"
                            className="admin-btn admin-btn-primary"
                            disabled={saving}
                        >
                            <i
                                className={`fa-solid ${editingId ? "fa-check" : "fa-plus"}`}
                                aria-hidden="true"
                            ></i>
                            {saving
                                ? "Saving..."
                                : editingId
                                    ? "Update Achievement"
                                    : "Add Achievement"}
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

            <div className="admin-panel student-list-section">
                <div className="admin-panel-header">
                    <h2>All Achievements</h2>
                    <span className="admin-count-pill">{students.length}</span>
                </div>

                {loading ? (
                    <div className="admin-empty-state">
                        <i className="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
                        <h3>Loading achievements...</h3>
                    </div>
                ) : students.length === 0 ? (
                    <div className="admin-empty-state">
                        <i className="fa-solid fa-graduation-cap" aria-hidden="true"></i>
                        <h3>No Achievements Available</h3>
                        <p>Add a student achievement using the form above.</p>
                    </div>
                ) : (
                    <div className="student-list">
                        {students.map((student) => (
                            <article className="student-card" key={student._id}>
                                <div className="student-card-media">
                                    {student.photoUrl ? (
                                        <img
                                            src={student.photoUrl}
                                            alt={student.name}
                                            className="student-card-photo"
                                        />
                                    ) : (
                                        <div
                                            className="student-card-placeholder"
                                            aria-hidden="true"
                                        >
                                            <i className="fa-solid fa-user-graduate"></i>
                                            <span>No Photo</span>
                                        </div>
                                    )}
                                </div>

                                <div className="student-card-body">
                                    <div className="student-card-top">
                                        <div className="student-card-heading">
                                            <h3>{student.name}</h3>
                                            <h4>{student.achievement}</h4>
                                        </div>

                                        <span
                                            className={`admin-status-badge ${(student.status || "draft").toLowerCase()}`}
                                        >
                                            {student.status}
                                        </span>
                                    </div>

                                    <div className="student-card-meta">
                                        <span>
                                            <i className="fa-solid fa-tag" aria-hidden="true"></i>
                                            {student.category}
                                        </span>
                                        <span>
                                            <i className="fa-regular fa-calendar" aria-hidden="true"></i>
                                            {student.date}
                                        </span>
                                    </div>

                                    <p className="student-card-description">
                                        {student.description}
                                    </p>

                                    <div className="student-card-actions">
                                        <button
                                            type="button"
                                            className="admin-btn admin-btn-secondary admin-btn-sm"
                                            onClick={() => handleEdit(student)}
                                        >
                                            <i className="fa-solid fa-pen" aria-hidden="true"></i>
                                            Edit
                                        </button>

                                        <button
                                            type="button"
                                            className={`admin-btn admin-btn-sm ${
                                                student.status === "Published"
                                                    ? "admin-btn-gold"
                                                    : "admin-btn-success-soft"
                                            }`}
                                            onClick={() => toggleStatus(student._id)}
                                        >
                                            <i
                                                className={`fa-solid ${
                                                    student.status === "Published"
                                                        ? "fa-eye-slash"
                                                        : "fa-globe"
                                                }`}
                                                aria-hidden="true"
                                            ></i>
                                            {student.status === "Published"
                                                ? "Unpublish"
                                                : "Publish"}
                                        </button>

                                        <button
                                            type="button"
                                            className="admin-btn admin-btn-danger-soft admin-btn-sm"
                                            onClick={() => handleDelete(student._id)}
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

export default StudentManagement;
