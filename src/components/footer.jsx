
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useRef } from "react";

function Footer() {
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
        <footer className="footer">
            <div className="footer-content">
                <div className="footer-about">
                    <h2>Datti Venkayyapeta</h2>

                    <p>
                        Rooted in Agriculture • United by Humanity
                    </p>

                    <p>
                        Connecting our people and building a stronger village community.
                    </p>
                </div>

                <div className="footer-links">
                    <h3>Quick Links</h3>

                    <a href="/" onClick={handleHomeClick}>Home</a>

                    <a
                        href="/#latest-news"
                        onClick={(e) => handleSectionClick(e, "latest-news")}
                    >
                        News
                    </a>

                    <Link to="/jobs">Jobs</Link>

                    <a
                        href="/#village-gallery"
                        onClick={(e) => handleSectionClick(e, "village-gallery")}
                    >
                        Gallery
                    </a>

                    <a
                        href="/#upcoming-events"
                        onClick={(e) => handleSectionClick(e, "upcoming-events")}
                    >
                        Events
                    </a>

                    <Link to="/farmers">Farmer Corner</Link>

                    <Link to="/report-issue">Report Village Issue</Link>
                </div>

                <div className="footer-contact">
                    <h3>Contact</h3>

                    <p>Datti Venkayyapeta</p>
                    <p>Andhra Pradesh, India</p>

                    <p>
                        <i className="fa-solid fa-envelope"></i>{" "}
                        <a href="mailto:sudheerkumarpudi@gmail.com">
                            sudheerkumarpudi@gmail.com
                        </a>
                    </p>

                    <p>
                        <i className="fa-solid fa-phone"></i>{" "}
                        <a href="tel:+917032637775">
                            +91 7032637775
                        </a>
                    </p>
                </div>
            </div>

            <div className="footer-bottom">
                <p>
                    © {new Date().getFullYear()} Datti Venkayyapeta.
                    All rights reserved.
                </p>
            </div>
        </footer>
    );
}

export default Footer;
