import { Routes, Route, Navigate, Outlet } from "react-router-dom";

// Public components
import Header from "./components/header";
import Navbar from "./components/Navbar";
import Hero from "./components/hero";
import Statistics from "./components/Statistics";
import QuickAccess from "./components/quickaccess";
import LatestNews from "./components/latestnews";
import UpcomingEvents from "./components/upcomingevent";
import StudentAchievements from "./components/studentachivement";
import EmergencyContacts from "./components/emergencycontacts";
import Footer from "./components/footer";
import Gallery from "./components/Gallery.jsx";
import PublicPageShell from "./components/PublicPageShell.jsx";

// Public dedicated pages
import JobsPage from "./components/JobsPage.jsx";
import FarmerCorner from "./components/FarmerCorner.jsx";
import FarmerWeatherPage from "./components/FarmerWeatherPage.jsx";
import ReportIssue from "./components/ReportIssue.jsx";
import GalleryPage from "./components/GalleryPage.jsx";
import GalleryAlbumPage from "./components/GalleryAlbumPage.jsx";
import PWAUpdatePrompt from "./components/PWAUpdatePrompt.jsx";

// Admin components
import AdminDashboard from "./Admin/admindashboard.jsx";
import AdminLogin from "./Admin/AdminLogin.jsx";
import AdminLayout from "./Admin/pages/adminlayout.jsx";
import NewsManagement from "./Admin/pages/NewsManagement";
import EventsManagement from "./Admin/pages/EventsManagement.jsx";
import StudentManagement from "./Admin/pages/StudentManagement.jsx";
import ContactManagement from "./Admin/pages/ContactManagement.jsx";
import GalleryManagement from "./Admin/pages/GalleryManagement.jsx";
import JobsManagement from "./Admin/pages/JobsManagement.jsx";
import AdminManagement from "./Admin/pages/AdminManagement.jsx";
import IssuesManagement from "./Admin/pages/IssuesManagement.jsx";

import "./App.css";

// Public homepage (preserves existing homepage layout & sections)
function HomePage() {
    return (
        <>
            <div className="site-header">
                <Header />
                <Navbar />
            </div>

            <Hero />
            <Statistics />
            <QuickAccess />
            <LatestNews />
            <UpcomingEvents />
            <StudentAchievements />
            <Gallery />
            <EmergencyContacts />
            <Footer />
        </>
    );
}

// Dedicated inner pages reusing existing components cleanly
function NewsDedicatedPage() {
    return (
        <PublicPageShell fallback="/">
            <main className="dedicated-section-page">
                <LatestNews showAll />
            </main>
        </PublicPageShell>
    );
}

function EventsDedicatedPage() {
    return (
        <PublicPageShell fallback="/">
            <main className="dedicated-section-page">
                <UpcomingEvents />
            </main>
        </PublicPageShell>
    );
}

function StudentsDedicatedPage() {
    return (
        <PublicPageShell fallback="/">
            <main className="dedicated-section-page">
                <StudentAchievements />
            </main>
        </PublicPageShell>
    );
}

function ContactsDedicatedPage() {
    return (
        <PublicPageShell fallback="/">
            <main className="dedicated-section-page">
                <EmergencyContacts />
            </main>
        </PublicPageShell>
    );
}

function JobsDedicatedPage() {
    return (
        <PublicPageShell fallback="/">
            <JobsPage />
        </PublicPageShell>
    );
}

function FarmersDedicatedPage() {
    return (
        <PublicPageShell fallback="/">
            <FarmerCorner />
        </PublicPageShell>
    );
}

// Admin route protection
function ProtectedAdminRoute() {
    const isLoggedIn =
        sessionStorage.getItem("adminLoggedIn") === "true";

    return isLoggedIn ? (
        <Outlet />
    ) : (
        <Navigate to="/admin/login" replace />
    );
}

// Superadmin-only UI route guard (backend enforces true RBAC)
function SuperAdminRoute() {
    let adminUser = {};
    try {
        adminUser = JSON.parse(sessionStorage.getItem("adminUser") || "{}");
    } catch {
        adminUser = {};
    }

    return adminUser.role === "superadmin" ? (
        <Outlet />
    ) : (
        <Navigate to="/admin" replace />
    );
}

// Main app routes
function App() {
    return (
        <>
            <Routes>
                {/* Public website — dedicated URL for every major section */}
                <Route path="/" element={<HomePage />} />
                <Route path="/jobs" element={<JobsDedicatedPage />} />
                <Route path="/students" element={<StudentsDedicatedPage />} />
                <Route path="/gallery" element={<GalleryPage />} />
                <Route path="/gallery/:eventSlug" element={<GalleryAlbumPage />} />
                <Route path="/farmers" element={<FarmersDedicatedPage />} />
                <Route path="/farmers/weather" element={<FarmerWeatherPage />} />
                <Route path="/news" element={<NewsDedicatedPage />} />
                <Route path="/events" element={<EventsDedicatedPage />} />
                <Route path="/contacts" element={<ContactsDedicatedPage />} />
                <Route path="/report-issue" element={<ReportIssue />} />

                {/* Admin login */}
                <Route path="/admin/login" element={<AdminLogin />} />

                {/* Protected admin routes */}
                <Route element={<ProtectedAdminRoute />}>
                    <Route path="/admin" element={<AdminLayout />}>
                        <Route index element={<AdminDashboard />} />
                        <Route path="news" element={<NewsManagement />} />
                        <Route path="events" element={<EventsManagement />} />
                        <Route path="students" element={<StudentManagement />} />
                        <Route path="contacts" element={<ContactManagement />} />
                        <Route path="gallery" element={<GalleryManagement />} />
                        <Route path="jobs" element={<JobsManagement />} />
                        <Route path="issues" element={<IssuesManagement />} />
                        <Route element={<SuperAdminRoute />}>
                            <Route path="admins" element={<AdminManagement />} />
                        </Route>
                    </Route>
                </Route>

                {/* Unknown routes */}
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <PWAUpdatePrompt />
        </>
    );
}

export default App;
