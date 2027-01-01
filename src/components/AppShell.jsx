import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import GlobalSearch from "./GlobalSearch";
import { usePWAInstall } from "../context/InstallContext";
import "./AppShell.css";

const desktopNavItems = [
    { path: "/", icon: "fa-house", label: "Home", end: true },
    { path: "/news", icon: "fa-newspaper", label: "Village News" },
    { path: "/jobs", icon: "fa-briefcase", label: "Jobs" },
    { path: "/students", icon: "fa-graduation-cap", label: "Students" },
    { path: "/gallery", icon: "fa-images", label: "Village Gallery" },
    { path: "/events", icon: "fa-calendar-days", label: "Village Events" },
    { path: "/farmers", icon: "fa-seedling", label: "Farmer Info" },
    { path: "/weather", icon: "fa-cloud-sun", label: "Weather & Climate" },
    { path: "/report-issue", icon: "fa-circle-exclamation", label: "Report Issue" },
    { path: "/contacts", icon: "fa-phone", label: "Contacts" }
];

const mobileTabs = [
    { path: "/", icon: "fa-house", label: "Home", end: true },
    { path: "/news", icon: "fa-newspaper", label: "News" },
    { path: "/gallery", icon: "fa-images", label: "Gallery" },
    { path: "/jobs", icon: "fa-briefcase", label: "Jobs" },
    { path: "/more", icon: "fa-grip", label: "More" }
];

function AppShell({ title = "", backFallback = "/", isHome = false, children }) {
    const navigate = useNavigate();
    const location = useLocation();
    const [showSearch, setShowSearch] = useState(false);

    const { canInstall, isInstalled, isAndroid, apkAvailable, apkUrl, promptInstall, statusMessage, clearStatus } =
        usePWAInstall();

    useEffect(() => {
        if (!statusMessage) return;
        const timer = window.setTimeout(clearStatus, 4500);
        return () => window.clearTimeout(timer);
    }, [statusMessage, clearStatus]);

    // Close inline mobile search and jump to top like a native app screen on route change
    useEffect(() => {
        setShowSearch(false);
        window.scrollTo({ top: 0, behavior: "instant" });
    }, [location.pathname]);

    const handleBack = () => {
        const idx = window.history?.state?.idx;
        if (typeof idx === "number" && idx > 0) {
            navigate(-1);
        } else {
            navigate(backFallback);
        }
    };

    const handleInstallClick = async () => {
        await promptInstall();
    };

    return (
        <div className="app-shell">
            {/* Desktop App Sidebar */}
            <aside className="app-sidebar" aria-label="Application navigation">
                <Link to="/" className="app-sidebar-brand">
                    <img
                        src="/icons/pwa-192x192.png"
                        alt="Mana Ooru Mana Balam"
                        className="app-sidebar-emblem"
                    />
                    <div className="app-sidebar-brand-text">
                        <strong>Mana Ooru</strong>
                        <span>Datti Venkayyapeta</span>
                    </div>
                </Link>

                <nav className="app-sidebar-nav">
                    {desktopNavItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.end}
                            className={({ isActive }) =>
                                isActive ? "app-side-link active" : "app-side-link"
                            }
                        >
                            <i className={`fa-solid ${item.icon}`} aria-hidden="true"></i>
                            <span>{item.label}</span>
                        </NavLink>
                    ))}
                </nav>

                <div className="app-sidebar-footer">
                    {canInstall && (
                        <button
                            type="button"
                            className="app-side-install-btn"
                            onClick={handleInstallClick}
                        >
                            <i className="fa-solid fa-download" aria-hidden="true"></i>
                            <span>Install App</span>
                        </button>
                    )}

                    {isInstalled && (
                        <div className="app-installed-badge">
                            <i className="fa-solid fa-circle-check" aria-hidden="true"></i>
                            <span>App Installed</span>
                        </div>
                    )}

                    <Link to="/admin/login" className="app-side-admin-link">
                        <i className="fa-solid fa-user-shield" aria-hidden="true"></i>
                        <span>Admin Console</span>
                    </Link>
                </div>
            </aside>

            {/* Main App Column */}
            <div className="app-main">
                {/* Compact Native-Style App Top Bar */}
                <header className="app-topbar">
                    <div className="app-topbar-left">
                        {isHome ? (
                            <div className="app-topbar-brand">
                                <img
                                    src="/icons/pwa-192x192.png"
                                    alt="Mana Ooru Mana Balam"
                                    className="app-topbar-emblem"
                                />
                                <div className="app-topbar-brand-text">
                                    <strong>Mana Ooru Mana Balam</strong>
                                    <span>Datti Venkayyapeta</span>
                                </div>
                            </div>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    className="app-back-btn"
                                    onClick={handleBack}
                                    aria-label="Go back"
                                >
                                    <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
                                </button>
                                <h1 className="app-topbar-title">{title}</h1>
                            </>
                        )}
                    </div>

                    <div className="app-topbar-desktop-search">
                        <GlobalSearch />
                    </div>

                    <div className="app-topbar-right">
                        <button
                            type="button"
                            className="app-icon-btn mobile-only"
                            onClick={() => setShowSearch((prev) => !prev)}
                            aria-label={showSearch ? "Close search" : "Search"}
                        >
                            <i
                                className={`fa-solid ${showSearch ? "fa-xmark" : "fa-magnifying-glass"}`}
                                aria-hidden="true"
                            ></i>
                        </button>

                        {!isInstalled && canInstall && (
                            <button
                                type="button"
                                className="app-topbar-install-btn"
                                onClick={handleInstallClick}
                                aria-label="Install App"
                            >
                                <i className="fa-solid fa-download" aria-hidden="true"></i>
                                <span>Install App</span>
                            </button>
                        )}

                        {!isInstalled && !canInstall && isAndroid && apkAvailable && (
                            <a
                                href={apkUrl}
                                download="mana-ooru-mana-balam.apk"
                                className="app-topbar-install-btn apk"
                            >
                                <i className="fa-brands fa-android" aria-hidden="true"></i>
                                <span>APK</span>
                            </a>
                        )}

                        <Link
                            to="/admin/login"
                            className="app-topbar-admin-btn"
                            aria-label="Admin Console"
                            title="Admin Console"
                        >
                            <i className="fa-solid fa-user-shield" aria-hidden="true"></i>
                            <span className="desktop-only-label">Admin</span>
                        </Link>
                    </div>
                </header>

                {/* Expandable Mobile Search Bar */}
                {showSearch && (
                    <div className="app-mobile-search-bar">
                        <GlobalSearch />
                    </div>
                )}

                {/* Honest Install Feedback Toast */}
                {statusMessage && (
                    <div className="app-status-toast" role="status">
                        <i className="fa-solid fa-circle-info" aria-hidden="true"></i>
                        <span>{statusMessage}</span>
                        <button
                            type="button"
                            onClick={clearStatus}
                            aria-label="Dismiss notification"
                        >
                            <i className="fa-solid fa-xmark" aria-hidden="true"></i>
                        </button>
                    </div>
                )}

                {/* Active App Screen Content */}
                <div className="app-screen-content">
                    {children}
                </div>
            </div>

            {/* Mobile Fixed Bottom Navigation Bar */}
            <nav className="app-bottom-nav" aria-label="Bottom navigation">
                {mobileTabs.map((tab) => (
                    <NavLink
                        key={tab.path}
                        to={tab.path}
                        end={tab.end}
                        className={({ isActive }) =>
                            isActive ? "app-bottom-tab active" : "app-bottom-tab"
                        }
                    >
                        <span className="app-tab-icon-wrap">
                            <i className={`fa-solid ${tab.icon}`} aria-hidden="true"></i>
                        </span>
                        <span className="app-tab-label">{tab.label}</span>
                    </NavLink>
                ))}
            </nav>
        </div>
    );
}

export default AppShell;
