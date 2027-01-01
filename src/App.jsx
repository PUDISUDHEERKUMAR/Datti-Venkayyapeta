import { Routes, Route, Navigate, Outlet } from "react-router-dom";

// App context & shell
import { InstallProvider } from "./context/InstallContext.jsx";
import AppShell from "./components/AppShell.jsx";
import AppHome from "./components/AppHome.jsx";
import MoreScreen from "./components/MoreScreen.jsx";
import PublicPageShell from "./components/PublicPageShell.jsx";
import PWAUpdatePrompt from "./components/PWAUpdatePrompt.jsx";

// Public feature screens
import LatestNews from "./components/latestnews";
import UpcomingEvents from "./components/upcomingevent";
import StudentAchievements from "./components/studentachivement";
import EmergencyContacts from "./components/emergencycontacts";
import JobsPage from "./components/JobsPage.jsx";
import FarmerCorner from "./components/FarmerCorner.jsx";
import FarmerWeatherPage from "./components/FarmerWeatherPage.jsx";
import ReportIssue from "./components/ReportIssue.jsx";
import GalleryPage from "./components/GalleryPage.jsx";
import GalleryAlbumPage from "./components/GalleryAlbumPage.jsx";

// Admin console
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

// App Home Screen
function HomeScreen() {
    return (
        <AppShell isHome>
            <AppHome />
        </AppShell>
    );
}

// More Menu Screen
function MoreAppScreen() {
    return (
        <AppShell title="More" backFallback="/">
            <MoreScreen />
        </AppShell>
    );
}

// Dedicated inner feature screens
function NewsScreen() {
    return (
        <PublicPageShell title="Village News" fallback="/">
            <main className="dedicated-section-page">
                <LatestNews showAll />
            </main>
        </PublicPageShell>
    );
}

function EventsScreen() {
    return (
        <PublicPageShell title="Village Events" fallback="/">
            <main className="dedicated-section-page">
                <UpcomingEvents />
            </main>
        </PublicPageShell>
    );
}

function StudentsScreen() {
    return (
        <PublicPageShell title="Students & Achievers" fallback="/">
            <main className="dedicated-section-page">
                <StudentAchievements />
            </main>
        </PublicPageShell>
    );
}

function ContactsScreen() {
    return (
        <PublicPageShell title="Contact Information" fallback="/">
            <main className="dedicated-section-page">
                <EmergencyContacts />
            </main>
        </PublicPageShell>
    );
}

function JobsScreen() {
    return (
        <PublicPageShell title="Jobs & Opportunities" fallback="/">
            <JobsPage />
        </PublicPageShell>
    );
}

function FarmersScreen() {
    return (
        <PublicPageShell title="Farmer Information" fallback="/">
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

function App() {
    return (
        <InstallProvider>
            <Routes>
                {/* App-style public screens */}
                <Route path="/" element={<HomeScreen />} />
                <Route path="/more" element={<MoreAppScreen />} />
                <Route path="/news" element={<NewsScreen />} />
                <Route path="/jobs" element={<JobsScreen />} />
                <Route path="/students" element={<StudentsScreen />} />
                <Route path="/gallery" element={<GalleryPage />} />
                <Route path="/gallery/:eventSlug" element={<GalleryAlbumPage />} />
                <Route path="/events" element={<EventsScreen />} />
                <Route path="/farmers" element={<FarmersScreen />} />
                <Route path="/weather" element={<FarmerWeatherPage />} />
                <Route path="/farmers/weather" element={<FarmerWeatherPage />} />
                <Route path="/report-issue" element={<ReportIssue />} />
                <Route path="/contacts" element={<ContactsScreen />} />

                {/* Admin console */}
                <Route path="/admin/login" element={<AdminLogin />} />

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

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <PWAUpdatePrompt />
        </InstallProvider>
    );
}

export default App;
