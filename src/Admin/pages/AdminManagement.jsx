import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { logActivity } from "../../utils/activityLogger";
import "./adminmanagement.css";

const API_URL =
    import.meta.env.VITE_API_URL || "https://datti-venkayyapeta.onrender.com";

const USERNAME_PATTERN = /^[a-z0-9._-]+$/;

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

function AdminManagement() {
    const navigate = useNavigate();

    const [admins, setAdmins] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const [fullName, setFullName] = useState("");
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [saving, setSaving] = useState(false);
    const [busyId, setBusyId] = useState(null);

    const currentAdmin = (() => {
        try {
            return JSON.parse(sessionStorage.getItem("adminUser") || "{}");
        } catch {
            return {};
        }
    })();

    const handleUnauthorized = useCallback(() => {
        sessionStorage.removeItem("adminLoggedIn");
        sessionStorage.removeItem("adminToken");
        sessionStorage.removeItem("adminUser");
        navigate("/admin/login", { replace: true });
    }, [navigate]);

    const getAuthHeaders = () => ({
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionStorage.getItem("adminToken")}`
    });

    const loadAdmins = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(`${API_URL}/api/admins`, {
                headers: getAuthHeaders()
            });

            if (response.status === 401) {
                handleUnauthorized();
                return;
            }

            const data = await response.json().catch(() => ({}));

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to load admin accounts.");
            }

            setAdmins(data.admins || []);
        } catch (err) {
            setError(err.message || "Unable to load admin accounts.");
        } finally {
            setLoading(false);
        }
    }, [handleUnauthorized]);

    useEffect(() => {
        loadAdmins();
    }, [loadAdmins]);

    const resetForm = () => {
        setFullName("");
        setUsername("");
        setPassword("");
        setConfirmPassword("");
        setShowPassword(false);
        setShowConfirmPassword(false);
    };

    const handleCreateAdmin = async (e) => {
        e.preventDefault();
        setError("");
        setSuccessMessage("");

        const trimmedName = fullName.trim();
        const normalizedUsername = username.trim().toLowerCase();

        if (trimmedName.length < 2) {
            setError("Full name must be at least 2 characters.");
            return;
        }

        if (
            normalizedUsername.length < 3 ||
            normalizedUsername.length > 30 ||
            !USERNAME_PATTERN.test(normalizedUsername)
        ) {
            setError(
                "Username must be 3–30 characters using lowercase letters, numbers, dots, underscores, or hyphens."
            );
            return;
        }

        if (
            password.length < 8 ||
            !/[A-Z]/.test(password) ||
            !/[a-z]/.test(password) ||
            !/[0-9]/.test(password)
        ) {
            setError(
                "Password must be at least 8 characters and include an uppercase letter, a lowercase letter, and a number."
            );
            return;
        }

        if (password !== confirmPassword) {
            setError("Password and confirm password do not match.");
            return;
        }

        setSaving(true);

        try {
            const response = await fetch(`${API_URL}/api/admins`, {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    fullName: trimmedName,
                    username: normalizedUsername,
                    password,
                    confirmPassword
                })
            });

            if (response.status === 401) {
                handleUnauthorized();
                return;
            }

            const data = await response.json().catch(() => ({}));

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to create admin account.");
            }

            logActivity(
                "Admin Account Created",
                `${data.admin.fullName} (@${data.admin.username})`
            );

            setSuccessMessage(
                `Admin account "${data.admin.fullName}" (@${data.admin.username}) created successfully.`
            );
            resetForm();
            await loadAdmins();
        } catch (err) {
            setError(err.message || "Unable to create admin account.");
        } finally {
            setSaving(false);
        }
    };

    const handleToggleStatus = async (admin) => {
        const nextActive = !admin.isActive;
        const actionLabel = nextActive ? "activate" : "deactivate";

        if (
            !nextActive &&
            !window.confirm(
                `Deactivate "${admin.fullName}" (@${admin.username})? They will immediately lose access to the admin portal.`
            )
        ) {
            return;
        }

        setBusyId(admin.id);
        setError("");
        setSuccessMessage("");

        try {
            const response = await fetch(
                `${API_URL}/api/admins/${admin.id}/status`,
                {
                    method: "PATCH",
                    headers: getAuthHeaders(),
                    body: JSON.stringify({ isActive: nextActive })
                }
            );

            if (response.status === 401) {
                handleUnauthorized();
                return;
            }

            const data = await response.json().catch(() => ({}));

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || `Unable to ${actionLabel} admin account.`
                );
            }

            logActivity(
                nextActive ? "Admin Account Activated" : "Admin Account Deactivated",
                `${admin.fullName} (@${admin.username})`
            );

            setSuccessMessage(data.message);
            await loadAdmins();
        } catch (err) {
            setError(err.message || `Unable to ${actionLabel} admin account.`);
        } finally {
            setBusyId(null);
        }
    };

    const handleDelete = async (admin) => {
        if (
            !window.confirm(
                `Permanently delete admin account "${admin.fullName}" (@${admin.username})? This action cannot be undone.`
            )
        ) {
            return;
        }

        setBusyId(admin.id);
        setError("");
        setSuccessMessage("");

        try {
            const response = await fetch(`${API_URL}/api/admins/${admin.id}`, {
                method: "DELETE",
                headers: getAuthHeaders()
            });

            if (response.status === 401) {
                handleUnauthorized();
                return;
            }

            const data = await response.json().catch(() => ({}));

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to delete admin account.");
            }

            logActivity(
                "Admin Account Deleted",
                `${admin.fullName} (@${admin.username})`
            );

            setSuccessMessage(
                `Admin account "${admin.fullName}" (@${admin.username}) deleted successfully.`
            );
            setAdmins((prev) => prev.filter((item) => item.id !== admin.id));
        } catch (err) {
            setError(err.message || "Unable to delete admin account.");
        } finally {
            setBusyId(null);
        }
    };

    const totalCount = admins.length;
    const activeCount = admins.filter((item) => item.isActive).length;
    const inactiveCount = totalCount - activeCount;
    const superadminCount = admins.filter((item) => item.role === "superadmin").length;

    return (
        <section className="admin-content admin-mgmt-page">
            <div className="admin-page-header">
                <div className="admin-page-header-text">
                    <h1>Manage Admins</h1>
                    <p>
                        Create administrator accounts, control access status, and manage village portal roles.
                    </p>
                </div>
                <span className="admin-mgmt-role-pill">
                    <i className="fa-solid fa-shield-halved" aria-hidden="true"></i>
                    <span>Superadmin Only</span>
                </span>
            </div>

            {error && (
                <div className="admin-error-banner" role="alert">
                    <i className="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
                    <span>{error}</span>
                </div>
            )}

            {successMessage && (
                <div className="admin-mgmt-success-banner" role="status">
                    <i className="fa-solid fa-circle-check" aria-hidden="true"></i>
                    <span>{successMessage}</span>
                </div>
            )}

            {/* Summary Metrics */}
            <div className="admin-mgmt-summary">
                <div className="admin-mgmt-stat">
                    <div className="admin-mgmt-stat-icon green" aria-hidden="true">
                        <i className="fa-solid fa-users"></i>
                    </div>
                    <div>
                        <span>Total Admins</span>
                        <strong>{loading ? "—" : totalCount}</strong>
                    </div>
                </div>

                <div className="admin-mgmt-stat">
                    <div className="admin-mgmt-stat-icon forest" aria-hidden="true">
                        <i className="fa-solid fa-user-check"></i>
                    </div>
                    <div>
                        <span>Active Accounts</span>
                        <strong>{loading ? "—" : activeCount}</strong>
                    </div>
                </div>

                <div className="admin-mgmt-stat">
                    <div className="admin-mgmt-stat-icon gold" aria-hidden="true">
                        <i className="fa-solid fa-user-slash"></i>
                    </div>
                    <div>
                        <span>Inactive Accounts</span>
                        <strong>{loading ? "—" : inactiveCount}</strong>
                    </div>
                </div>

                <div className="admin-mgmt-stat">
                    <div className="admin-mgmt-stat-icon slate" aria-hidden="true">
                        <i className="fa-solid fa-shield-halved"></i>
                    </div>
                    <div>
                        <span>Superadmins</span>
                        <strong>{loading ? "—" : superadminCount}</strong>
                    </div>
                </div>
            </div>

            {/* Create Admin Form */}
            <div className="admin-panel">
                <div className="admin-panel-header">
                    <h2>Create New Admin</h2>
                    <span className="admin-mgmt-hint-pill">Role: Admin</span>
                </div>

                <form onSubmit={handleCreateAdmin} noValidate>
                    <div className="admin-mgmt-form-grid">
                        <div className="admin-field">
                            <label htmlFor="new-admin-fullname">Full Name *</label>
                            <input
                                id="new-admin-fullname"
                                type="text"
                                value={fullName}
                                onChange={(e) => {
                                    setFullName(e.target.value);
                                    setError("");
                                    setSuccessMessage("");
                                }}
                                placeholder="e.g. Ramesh Kumar"
                                autoComplete="off"
                                maxLength={100}
                                required
                                disabled={saving}
                            />
                        </div>

                        <div className="admin-field">
                            <label htmlFor="new-admin-username">Username *</label>
                            <input
                                id="new-admin-username"
                                type="text"
                                value={username}
                                onChange={(e) => {
                                    setUsername(e.target.value);
                                    setError("");
                                    setSuccessMessage("");
                                }}
                                placeholder="e.g. ramesh.admin"
                                autoComplete="off"
                                maxLength={30}
                                required
                                disabled={saving}
                            />
                            <small className="admin-mgmt-field-note">
                                3–30 chars: lowercase letters, numbers, dot, underscore, or hyphen.
                            </small>
                        </div>

                        <div className="admin-field">
                            <label htmlFor="new-admin-password">Password *</label>
                            <div className="admin-mgmt-pw-wrap">
                                <input
                                    id="new-admin-password"
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => {
                                        setPassword(e.target.value);
                                        setError("");
                                        setSuccessMessage("");
                                    }}
                                    placeholder="Create a strong password"
                                    autoComplete="new-password"
                                    required
                                    disabled={saving}
                                />
                                <button
                                    type="button"
                                    className="admin-mgmt-pw-toggle"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                    tabIndex={-1}
                                >
                                    <i
                                        className={`fa-solid ${showPassword ? "fa-eye-slash" : "fa-eye"}`}
                                        aria-hidden="true"
                                    ></i>
                                </button>
                            </div>
                            <small className="admin-mgmt-field-note">
                                Min 8 characters with uppercase, lowercase, and a number.
                            </small>
                        </div>

                        <div className="admin-field">
                            <label htmlFor="new-admin-confirm">Confirm Password *</label>
                            <div className="admin-mgmt-pw-wrap">
                                <input
                                    id="new-admin-confirm"
                                    type={showConfirmPassword ? "text" : "password"}
                                    value={confirmPassword}
                                    onChange={(e) => {
                                        setConfirmPassword(e.target.value);
                                        setError("");
                                        setSuccessMessage("");
                                    }}
                                    placeholder="Re-enter password"
                                    autoComplete="new-password"
                                    required
                                    disabled={saving}
                                />
                                <button
                                    type="button"
                                    className="admin-mgmt-pw-toggle"
                                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                                    aria-label={
                                        showConfirmPassword ? "Hide confirm password" : "Show confirm password"
                                    }
                                    tabIndex={-1}
                                >
                                    <i
                                        className={`fa-solid ${showConfirmPassword ? "fa-eye-slash" : "fa-eye"}`}
                                        aria-hidden="true"
                                    ></i>
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="admin-mgmt-form-actions">
                        <button
                            type="submit"
                            className="admin-btn admin-btn-primary"
                            disabled={saving}
                        >
                            <i
                                className={`fa-solid ${saving ? "fa-spinner fa-spin" : "fa-user-plus"}`}
                                aria-hidden="true"
                            ></i>
                            <span>{saving ? "Creating..." : "Create Admin Account"}</span>
                        </button>

                        <button
                            type="button"
                            className="admin-btn admin-btn-secondary"
                            onClick={() => {
                                resetForm();
                                setError("");
                                setSuccessMessage("");
                            }}
                            disabled={saving}
                        >
                            Clear Form
                        </button>
                    </div>
                </form>
            </div>

            {/* Admin Accounts List */}
            <div className="admin-panel">
                <div className="admin-panel-header">
                    <h2>Admin Accounts</h2>
                    <span className="admin-count-pill">{admins.length}</span>
                </div>

                {loading ? (
                    <div className="admin-empty-state">
                        <i className="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
                        <h3>Loading admin accounts...</h3>
                    </div>
                ) : admins.length === 0 ? (
                    <div className="admin-empty-state">
                        <i className="fa-solid fa-users" aria-hidden="true"></i>
                        <h3>No Admin Accounts Found</h3>
                        <p>Create a new administrator account using the form above.</p>
                    </div>
                ) : (
                    <div className="admin-mgmt-list">
                        {admins.map((admin) => {
                            const isSelf =
                                String(admin.id) === String(currentAdmin.id) ||
                                admin.username === currentAdmin.username;
                            const isSuper = admin.role === "superadmin";
                            const isProtected = isSelf || isSuper;
                            const isBusy = busyId === admin.id;
                            const initial = (admin.fullName || admin.username || "A")
                                .charAt(0)
                                .toUpperCase();

                            return (
                                <article className="admin-account-card" key={admin.id}>
                                    <div className="admin-account-main">
                                        <div
                                            className={`admin-account-avatar ${
                                                isSuper ? "super" : ""
                                            }`}
                                            aria-hidden="true"
                                        >
                                            {initial}
                                        </div>

                                        <div className="admin-account-info">
                                            <div className="admin-account-title-row">
                                                <h3>{admin.fullName || admin.username}</h3>
                                                {isSelf && (
                                                    <span className="admin-you-badge">You</span>
                                                )}
                                            </div>
                                            <p className="admin-account-username">
                                                @{admin.username}
                                            </p>
                                        </div>

                                        <div className="admin-account-badges">
                                            <span
                                                className={`admin-role-badge ${
                                                    isSuper ? "superadmin" : "admin"
                                                }`}
                                            >
                                                <i
                                                    className={`fa-solid ${
                                                        isSuper ? "fa-shield-halved" : "fa-user-tie"
                                                    }`}
                                                    aria-hidden="true"
                                                ></i>
                                                {isSuper ? "Superadmin" : "Admin"}
                                            </span>

                                            <span
                                                className={`admin-status-badge ${
                                                    admin.isActive ? "published" : "rejected"
                                                }`}
                                            >
                                                {admin.isActive ? "Active" : "Inactive"}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="admin-account-meta">
                                        <span>
                                            <i className="fa-regular fa-calendar-plus" aria-hidden="true"></i>
                                            <strong>Created:</strong> {formatDate(admin.createdAt)}
                                        </span>
                                        <span>
                                            <i className="fa-regular fa-clock" aria-hidden="true"></i>
                                            <strong>Updated:</strong> {formatDate(admin.updatedAt)}
                                        </span>
                                    </div>

                                    <div className="admin-account-actions">
                                        {isProtected ? (
                                            <span className="admin-protected-note">
                                                <i className="fa-solid fa-lock" aria-hidden="true"></i>
                                                {isSelf
                                                    ? "Your active superadmin account is protected."
                                                    : "Superadmin accounts are protected."}
                                            </span>
                                        ) : (
                                            <>
                                                <button
                                                    type="button"
                                                    className={`admin-btn admin-btn-sm ${
                                                        admin.isActive
                                                            ? "admin-btn-gold"
                                                            : "admin-btn-success-soft"
                                                    }`}
                                                    onClick={() => handleToggleStatus(admin)}
                                                    disabled={isBusy}
                                                >
                                                    <i
                                                        className={`fa-solid ${
                                                            admin.isActive
                                                                ? "fa-user-slash"
                                                                : "fa-user-check"
                                                        }`}
                                                        aria-hidden="true"
                                                    ></i>
                                                    {isBusy
                                                        ? "Updating..."
                                                        : admin.isActive
                                                            ? "Deactivate"
                                                            : "Activate"}
                                                </button>

                                                <button
                                                    type="button"
                                                    className="admin-btn admin-btn-danger-soft admin-btn-sm"
                                                    onClick={() => handleDelete(admin)}
                                                    disabled={isBusy}
                                                >
                                                    <i className="fa-solid fa-trash" aria-hidden="true"></i>
                                                    Delete
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>
        </section>
    );
}

export default AdminManagement;
