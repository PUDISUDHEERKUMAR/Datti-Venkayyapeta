import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { cleanOldActivities } from "../utils/activityLogger";
import "./admindashboard.css";

const API_URL = import.meta.env.VITE_API_URL || "https://datti-venkayyapeta.onrender.com";

function readActivities() {
    try {
        return JSON.parse(
            localStorage.getItem("villageActivities") || "[]"
        );
    } catch (error) {
        console.error("Unable to load activities:", error);
        return [];
    }
}

function AdminDashboard() {
    const [dashboardStats, setDashboardStats] = useState([
        { icon: "fa-newspaper", title: "Total News", count: 0, link: "/admin/news", accent: "green" },
        { icon: "fa-calendar-days", title: "Upcoming Events", count: 0, link: "/admin/events", accent: "forest" },
        { icon: "fa-graduation-cap", title: "Student Achievements", count: 0, link: "/admin/students", accent: "gold" },
        { icon: "fa-phone-volume", title: "Emergency Contacts", count: 0, link: "/admin/contacts", accent: "slate" }
    ]);

    const [activities, setActivities] = useState(readActivities);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        cleanOldActivities();
        setActivities(readActivities());

        const getHeaders = () => ({
            Authorization: `Bearer ${sessionStorage.getItem("adminToken")}`
        });

        const loadDashboard = async () => {
            try {
                const endpoints = [
                    `${API_URL}/api/village-news/admin/all`,
                    `${API_URL}/api/events/admin/all`,
                    `${API_URL}/api/students/admin/all`,
                    `${API_URL}/api/contacts/admin/all`
                ];

                const responses = await Promise.all(
                    endpoints.map((url) =>
                        fetch(url, { headers: getHeaders() })
                    )
                );

                const results = await Promise.all(
                    responses.map(async (response) => {
                        const data = await response.json();

                        if (!response.ok || !data.success) {
                            throw new Error(
                                data.message || "Unable to load dashboard data"
                            );
                        }

                        return data;
                    })
                );

                const news = results[0].news || [];
                const events = results[1].events || [];
                const students = results[2].students || [];
                const contacts = results[3].contacts || [];

                const today = new Date();
                const localToday = [
                    today.getFullYear(),
                    String(today.getMonth() + 1).padStart(2, "0"),
                    String(today.getDate()).padStart(2, "0")
                ].join("-");

                const upcomingEvents = events.filter(
                    (event) =>
                        event.status === "Published" &&
                        event.date >= localToday
                );

                setDashboardStats([
                    {
                        icon: "fa-newspaper",
                        title: "Total News",
                        count: news.length,
                        link: "/admin/news",
                        accent: "green"
                    },
                    {
                        icon: "fa-calendar-days",
                        title: "Upcoming Events",
                        count: upcomingEvents.length,
                        link: "/admin/events",
                        accent: "forest"
                    },
                    {
                        icon: "fa-graduation-cap",
                        title: "Student Achievements",
                        count: students.filter(
                            (student) => student.status === "Published"
                        ).length,
                        link: "/admin/students",
                        accent: "gold"
                    },
                    {
                        icon: "fa-phone-volume",
                        title: "Emergency Contacts",
                        count: contacts.filter(
                            (contact) => contact.status === "Published"
                        ).length,
                        link: "/admin/contacts",
                        accent: "slate"
                    }
                ]);
            } catch (error) {
                console.error("Dashboard loading error:", error);
            } finally {
                setLoading(false);
            }
        };

        loadDashboard();

        const updateActivities = () => {
            setActivities(readActivities());
        };

        window.addEventListener(
            "villageActivitiesUpdated",
            updateActivities
        );

        return () => {
            window.removeEventListener(
                "villageActivitiesUpdated",
                updateActivities
            );
        };
    }, []);

    const formatDate = (timestamp) => {
        const date = new Date(timestamp);

        if (Number.isNaN(date.getTime())) {
            return "Date unavailable";
        }

        return date.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
        });
    };

    const getActivityIcon = (action = "") => {
        const lower = action.toLowerCase();
        if (lower.includes("news")) return "fa-newspaper";
        if (lower.includes("event")) return "fa-calendar-days";
        if (lower.includes("student")) return "fa-graduation-cap";
        if (lower.includes("contact")) return "fa-phone";
        if (lower.includes("gallery") || lower.includes("photo")) return "fa-images";
        if (lower.includes("job")) return "fa-briefcase";
        return "fa-clock";
    };

    return (
        <section className="admin-content admin-dashboard-page">
            <div className="admin-page-header">
                <div className="admin-page-header-text">
                    <h1>Dashboard Overview</h1>
                    <p>
                        Welcome back! Here is a summary of Datti Venkayyapeta updates and recent actions.
                    </p>
                </div>
                <span className="dashboard-date-pill">
                    <i className="fa-regular fa-calendar" aria-hidden="true"></i>
                    <span>
                        {new Date().toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric"
                        })}
                    </span>
                </span>
            </div>

            <div className="admin-stats">
                {dashboardStats.map((stat) => (
                    <Link
                        to={stat.link}
                        className={`admin-stat-card accent-${stat.accent}`}
                        key={stat.title}
                    >
                        <div className="stat-icon" aria-hidden="true">
                            <i className={`fa-solid ${stat.icon}`}></i>
                        </div>

                        <div className="stat-info">
                            <p>{stat.title}</p>
                            <h3>{loading ? "—" : stat.count}</h3>
                        </div>

                        <i
                            className="fa-solid fa-chevron-right stat-arrow"
                            aria-hidden="true"
                        ></i>
                    </Link>
                ))}
            </div>

            <section className="admin-panel activity-section">
                <div className="admin-panel-header">
                    <h2>Recent Activity</h2>
                    <span className="admin-count-pill">
                        {activities.length} {activities.length === 1 ? "Update" : "Updates"}
                    </span>
                </div>

                {activities.length === 0 ? (
                    <div className="admin-empty-state">
                        <i className="fa-solid fa-clipboard-list" aria-hidden="true"></i>
                        <h3>No Recent Activity</h3>
                        <p>
                            Activities will appear here when you add, edit, publish, or delete village information.
                        </p>
                    </div>
                ) : (
                    <div className="activity-list">
                        {activities.map((activity) => (
                            <div
                                className="activity-card"
                                key={activity.id}
                            >
                                <div className="activity-card-icon" aria-hidden="true">
                                    <i className={`fa-solid ${getActivityIcon(activity.action)}`}></i>
                                </div>

                                <div className="activity-card-info">
                                    <h3>{activity.action}</h3>
                                    <p>{activity.details}</p>
                                </div>

                                <span className="activity-card-time">
                                    <i className="fa-regular fa-clock" aria-hidden="true"></i>
                                    {formatDate(activity.timestamp)}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </section>
    );
}

export default AdminDashboard;
