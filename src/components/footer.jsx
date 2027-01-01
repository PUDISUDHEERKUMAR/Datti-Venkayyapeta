import { Link } from "react-router-dom";

function Footer() {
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

                    <Link to="/">Home</Link>
                    <Link to="/news">News</Link>
                    <Link to="/jobs">Jobs</Link>
                    <Link to="/students">Students</Link>
                    <Link to="/gallery">Gallery</Link>
                    <Link to="/events">Events</Link>
                    <Link to="/farmers">Farmer Corner</Link>
                    <Link to="/contacts">Contacts</Link>
                    <Link to="/report-issue">Report Village Issue</Link>
                </div>

                <div className="footer-contact">
                    <h3>Contact</h3>

                    <p>Datti Venkayyapeta</p>
                    <p>Andhra Pradesh, India</p>

                    <p>
                        <i className="fa-solid fa-envelope" aria-hidden="true"></i>{" "}
                        <a href="mailto:sudheerkumarpudi@gmail.com">
                            sudheerkumarpudi@gmail.com
                        </a>
                    </p>

                    <p>
                        <i className="fa-solid fa-phone" aria-hidden="true"></i>{" "}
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
