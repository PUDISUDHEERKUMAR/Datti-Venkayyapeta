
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

// Public pages
import JobsPage from "./components/JobsPage.jsx";
import FarmerCorner from "./components/FarmerCorner.jsx";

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

import "./App.css";

// Public homepage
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

// Main app routes
function App() {
    return (
        <Routes>

            {/* Public website */}
            <Route path="/" element={<HomePage />} />
            <Route path="/jobs" element={<JobsPage />} />
            <Route path="/farmers" element={<FarmerCorner />} />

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
                </Route>
            </Route>

            {/* Unknown routes */}
            <Route path="*" element={<Navigate to="/" replace />} />

        </Routes>
    );
}

export default App;
