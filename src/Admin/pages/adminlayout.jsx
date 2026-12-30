
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useState } from "react";
import "./adminlayout.css";

function AdminLayout() {
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const menuItems = [
        { path: "/admin", icon: "fa-gauge-high", title: "Dashboard", end: true },
        { path: "/admin/news", icon: "fa-newspaper", title: "Village News" },
        { path: "/admin/events", icon: "fa-calendar-days", title: "Events" },
        { path: "/admin/students", icon: "fa-graduation-cap", title: "Student Achievements" },
        { path: "/admin/contacts", icon: "fa-phone", title: "Emergency Contacts" },
        { path: "/admin/gallery", icon: "fa-images", title: "Gallery" },
        { path: "/admin/jobs", icon: "fa-briefcase", title: "Jobs & Opportunities" }
    ];

    const adminUser = JSON.parse(
        sessionStorage.getItem("adminUser") || "{}"
    );

    const handleLogout = () => {
        sessionStorage.removeItem("adminLoggedIn");
        sessionStorage.removeItem("adminToken");
        sessionStorage.removeItem("adminUser");

        navigate("/admin/login", { replace: true });
    };

    return (
        <div className="admin-layout">

            {/* Mobile menu button */}
            <button
                className="admin-mobile-menu"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                aria-label="Toggle sidebar"
            >
                <i className={`fa-solid ${sidebarOpen ? "fa-xmark" : "fa-bars"}`}></i>
            </button>

            {/* Sidebar */}
            <aside className={`admin-sidebar ${sidebarOpen ? "active" : ""}`}>

                <div className="admin-sidebar-header">
                    <h2>Mana Ooru</h2>
                    <p>MANA BALAM</p>
                </div>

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
                            <i className={`fa-solid ${item.icon}`}></i>
                            <span>{item.title}</span>
                        </NavLink>
                    ))}
                </nav>

                {/* Sidebar bottom */}
                <div className="admin-sidebar-bottom">

                    <div className="admin-user-info">
                        <div className="admin-user-avatar">
                            {adminUser.username
                                ? adminUser.username.charAt(0).toUpperCase()
                                : "A"}
                        </div>

                        <div>
                            <strong>{adminUser.username || "Administrator"}</strong>
                            <p>Admin Account</p>
                        </div>
                    </div>

                    <button
                        className="admin-logout-btn"
                        onClick={handleLogout}
                    >
                        <i className="fa-solid fa-right-from-bracket"></i>
                        <span>Logout</span>
                    </button>

                </div>
            </aside>

            {/* Mobile overlay */}
            {sidebarOpen && (
                <div
                    className="admin-sidebar-overlay"
                    onClick={() => setSidebarOpen(false)}
                ></div>
            )}

            {/* Main content */}
            <main className="admin-main">

                <header className="admin-topbar">
                    <div>
                        <h2>Mana Ooru Mana Balam</h2>
                        <p>Village Administration</p>
                    </div>

                    <div className="admin-profile">
                        <div className="profile-icon">
                            <i className="fa-solid fa-user"></i>
                        </div>

                        <div>
                            <h4>{adminUser.username || "Administrator"}</h4>
                            <span>Admin Account</span>
                        </div>
                    </div>
                </header>

                <Outlet />

            </main>
        </div>
    );
}

export default AdminLayout;
