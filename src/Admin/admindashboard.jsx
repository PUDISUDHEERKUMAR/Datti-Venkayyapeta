
import { useEffect, useState } from "react";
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
        { icon: "fa-newspaper", title: "Total News", count: 0 },
        { icon: "fa-calendar-days", title: "Upcoming Events", count: 0 },
        { icon: "fa-graduation-cap", title: "Student Achievements", count: 0 },
        { icon: "fa-phone-volume", title: "Emergency Contacts", count: 0 }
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
                        count: news.length
                    },
                    {
                        icon: "fa-calendar-days",
                        title: "Upcoming Events",
                        count: upcomingEvents.length
                    },
                    {
                        icon: "fa-graduation-cap",
                        title: "Student Achievements",
                        count: students.filter(
                            (student) => student.status === "Published"
                        ).length
                    },
                    {
                        icon: "fa-phone-volume",
                        title: "Emergency Contacts",
                        count: contacts.filter(
                            (contact) => contact.status === "Published"
                        ).length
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

    return (
        <section className="admin-content">
            <div className="admin-welcome">
                <h1>Dashboard Overview</h1>
                <p>
                    Welcome back! Here's what's happening in your village.
                </p>
            </div>

            <div className="admin-stats">
                {dashboardStats.map((stat) => (
                    <div className="admin-card" key={stat.title}>
                        <div className="stat-icon">
                            <i className={`fa-solid ${stat.icon}`}></i>
                        </div>

                        <div className="stat-info">
                            <p>{stat.title}</p>
                            <h3>{loading ? "..." : stat.count}</h3>
                        </div>
                    </div>
                ))}
            </div>

            <section className="activity-section">
                <div className="activity-header">
                    <h2>Recent Activity</h2>
                    <span>Latest Updates</span>
                </div>

                {activities.length === 0 ? (
                    <div className="activity-empty">
                        <i className="fa-solid fa-clipboard-list"></i>
                        <h3>No Recent Activity</h3>
                        <p>
                            Activities will appear here when you start
                            managing village information.
                        </p>
                    </div>
                ) : (
                    <div className="activity-list">
                        {activities.map((activity) => (
                            <div
                                className="activity-card"
                                key={activity.id}
                            >
                                <div className="activity-card-icon">
                                    <i className="fa-solid fa-clock"></i>
                                </div>

                                <div className="activity-card-info">
                                    <h3>{activity.action}</h3>
                                    <p>{activity.details}</p>
                                    <span>
                                        {formatDate(activity.timestamp)}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </section>
    );
}

export default AdminDashboard;
