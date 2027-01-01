import { NavLink, Link, Outlet, useNavigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import "./adminlayout.css";

const API_URL =
    import.meta.env.VITE_API_URL || "https://datti-venkayyapeta.onrender.com";

const baseMenuItems = [
    { path: "/admin", icon: "fa-gauge-high", title: "Dashboard", end: true },
    { path: "/admin/news", icon: "fa-newspaper", title: "Village News" },
    { path: "/admin/events", icon: "fa-calendar-days", title: "Events" },
    { path: "/admin/students", icon: "fa-graduation-cap", title: "Student Achievements" },
    { path: "/admin/contacts", icon: "fa-phone", title: "Emergency Contacts" },
    { path: "/admin/gallery", icon: "fa-images", title: "Gallery" },
    { path: "/admin/jobs", icon: "fa-briefcase", title: "Jobs & Opportunities" },
    { path: "/admin/issues", icon: "fa-triangle-exclamation", title: "Village Issues" }
];

const superAdminMenuItem = {
    path: "/admin/admins",
    icon: "fa-users-gear",
    title: "Manage Admins"
};

function readStoredAdmin() {
    try {
        return JSON.parse(sessionStorage.getItem("adminUser") || "{}");
    } catch {
        return {};
    }
}

function AdminLayout() {
    const navigate = useNavigate();
    const location = useLocation();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [adminUser, setAdminUser] = useState(readStoredAdmin);

    const isSuperAdmin = adminUser.role === "superadmin";
    const menuItems = isSuperAdmin
        ? [...baseMenuItems, superAdminMenuItem]
        : baseMenuItems;

    const displayName =
        adminUser.fullName || adminUser.username || "Administrator";
    const roleLabel = isSuperAdmin ? "Superadmin" : "Administrator";
    const avatarInitial = displayName.charAt(0).toUpperCase();

    const activeSection =
        menuItems.find((item) =>
            item.end
                ? location.pathname === item.path
                : location.pathname.startsWith(item.path)
        )?.title || "Village Administration";

    // Sync live admin identity & active status from backend on mount.
    // Deactivated or deleted accounts lose access immediately.
    useEffect(() => {
        const token = sessionStorage.getItem("adminToken");
        if (!token) {
            return;
        }

        let cancelled = false;

        const verifySession = async () => {
            try {
                const response = await fetch(`${API_URL}/api/auth/me`, {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });

                if (response.status === 401) {
                    sessionStorage.removeItem("adminLoggedIn");
                    sessionStorage.removeItem("adminToken");
                    sessionStorage.removeItem("adminUser");
                    if (!cancelled) {
                        navigate("/admin/login", { replace: true });
                    }
                    return;
                }

                if (!response.ok) return;

                const data = await response.json();
                if (!cancelled && data.success && data.admin) {
                    sessionStorage.setItem("adminUser", JSON.stringify(data.admin));
                    setAdminUser(data.admin);
                }
            } catch {
                // Keep existing session on transient network errors.
            }
        };

        verifySession();

        return () => {
            cancelled = true;
        };
    }, [navigate]);

    useEffect(() => {
        if (!sidebarOpen) return;

        const handleKeyDown = (e) => {
            if (e.key === "Escape") {
                setSidebarOpen(false);
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [sidebarOpen]);

    const handleLogout = () => {
        sessionStorage.removeItem("adminLoggedIn");
        sessionStorage.removeItem("adminToken");
        sessionStorage.removeItem("adminUser");

        navigate("/admin/login", { replace: true });
    };

    return (
        <div className="admin-layout">
            {/* Sidebar */}
            <aside
                className={`admin-sidebar ${sidebarOpen ? "active" : ""}`}
                aria-label="Admin Navigation"
            >
                <div className="admin-sidebar-header">
                    <Link
                        to="/admin"
                        className="admin-sidebar-logo-wrap"
                        aria-label="Datti Venkayyapeta Admin Home"
                        onClick={() => setSidebarOpen(false)}
                    >
                        <img
                            src="/images/logo.png"
                            alt="Datti Venkayyapeta"
                            className="admin-sidebar-logo"
                        />
                    </Link>
                    <button
                        type="button"
                        className="admin-sidebar-close"
                        onClick={() => setSidebarOpen(false)}
                        aria-label="Close sidebar"
                    >
                        <i className="fa-solid fa-xmark" aria-hidden="true"></i>
                    </button>
                </div>

                <div className="admin-sidebar-label">Management</div>

                <nav className="admin-sidebar-nav">
                    {menuItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.end}
                            className={({ isActive }) =>
                                isActive
                                    ? "admin-nav-link active"
                                    : "admin-nav-link"
                            }
                            onClick={() => setSidebarOpen(false)}
                        >
                            <i className={`fa-solid ${item.icon}`} aria-hidden="true"></i>
                            <span>{item.title}</span>
                        </NavLink>
                    ))}
                </nav>

                <div className="admin-sidebar-bottom">
                    <Link
                        to="/"
                        className="admin-view-site-link"
                        onClick={() => setSidebarOpen(false)}
                    >
                        <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
                        <span>View Public Site</span>
                    </Link>

                    <div className="admin-user-info">
                        <div className="admin-user-avatar" aria-hidden="true">
                            {avatarInitial}
                        </div>
                        <div className="admin-user-meta">
                            <strong>{displayName}</strong>
                            <p>{roleLabel}</p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="admin-logout-btn"
                        onClick={handleLogout}
                    >
                        <i className="fa-solid fa-right-from-bracket" aria-hidden="true"></i>
                        <span>Logout</span>
                    </button>
                </div>
            </aside>

            {/* Mobile/Tablet overlay */}
            {sidebarOpen && (
                <div
                    className="admin-sidebar-overlay"
                    onClick={() => setSidebarOpen(false)}
                    aria-hidden="true"
                ></div>
            )}

            {/* Main content shell */}
            <div className="admin-main">
                <header className="admin-topbar">
                    <div className="admin-topbar-left">
                        <button
                            type="button"
                            className="admin-mobile-menu"
                            onClick={() => setSidebarOpen((prev) => !prev)}
                            aria-label="Toggle navigation menu"
                            aria-expanded={sidebarOpen}
                        >
                            <i
                                className={`fa-solid ${sidebarOpen ? "fa-xmark" : "fa-bars"}`}
                                aria-hidden="true"
                            ></i>
                        </button>

                        <div className="admin-topbar-title">
                            <img
                                src="/images/logo.png"
                                alt="Datti Venkayyapeta"
                                className="admin-topbar-logo"
                            />
                            <span className="admin-topbar-divider" aria-hidden="true"></span>
                            <p className="admin-topbar-section">{activeSection}</p>
                        </div>
                    </div>

                    <div className="admin-profile">
                        <div className="admin-profile-avatar" aria-hidden="true">
                            {avatarInitial}
                        </div>
                        <div className="admin-profile-meta">
                            <h4>{displayName}</h4>
                            <span>{roleLabel}</span>
                        </div>
                    </div>
                </header>

                <main className="admin-main-body">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

export default AdminLayout;
