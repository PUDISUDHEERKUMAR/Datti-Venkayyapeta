
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useRef } from "react";

function Navbar() {
    const navigate = useNavigate();
    const location = useLocation();
    const pendingSection = useRef(null);

    useEffect(() => {
        if (location.pathname === "/" && pendingSection.current) {
            const sectionId = pendingSection.current;
            pendingSection.current = null;

            requestAnimationFrame(() => {
                document.getElementById(sectionId)?.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            });
        }
    }, [location.pathname]);

    const handleSectionClick = (event, sectionId) => {
        event.preventDefault();

        if (location.pathname !== "/") {
            pendingSection.current = sectionId;
            navigate("/");
        } else {
            document.getElementById(sectionId)?.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    };

    const handleHomeClick = (event) => {
        event.preventDefault();

        if (location.pathname !== "/") {
            navigate("/");
        } else {
            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });
        }
    };

    return (
        <nav>
            <div className="nav-option">
                <i className="fa-solid fa-house"></i>
                <a href="/" onClick={handleHomeClick}>Home</a>
            </div>

            <div className="nav-option">
                <i className="fa-solid fa-newspaper"></i>
                <a href="/#latest-news"
                    onClick={(e) => handleSectionClick(e, "latest-news")}>
                    News
                </a>
            </div>

            <div className="nav-option">
                <i className="fa-solid fa-briefcase"></i>
                <Link to="/jobs">Jobs</Link>
            </div>

            <div className="nav-option">
                <i className="fa-solid fa-image"></i>
                <a href="/#village-gallery"
                    onClick={(e) => handleSectionClick(e, "village-gallery")}>
                    Gallery
                </a>
            </div>

            <div className="nav-option">
                <i className="fa-solid fa-calendar"></i>
                <a href="/#upcoming-events"
                    onClick={(e) => handleSectionClick(e, "upcoming-events")}>
                    Events
                </a>
            </div>

            <div className="nav-option">
                <i className="fa-solid fa-seedling"></i>
                <Link to="/farmers">Farmer Corner</Link>
            </div>

            <div className="nav-option">
                <i className="fa-solid fa-circle-exclamation"></i>
                <Link to="/report-issue">Report Village Issue</Link>
            </div>
        </nav>
    );
}

export default Navbar;
