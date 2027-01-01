import { NavLink } from "react-router-dom";

function Navbar() {
    return (
        <nav aria-label="Main village navigation">
            <div className="nav-option">
                <i className="fa-solid fa-house" aria-hidden="true"></i>
                <NavLink to="/" end>Home</NavLink>
            </div>

            <div className="nav-option">
                <i className="fa-solid fa-newspaper" aria-hidden="true"></i>
                <NavLink to="/news">News</NavLink>
            </div>

            <div className="nav-option">
                <i className="fa-solid fa-briefcase" aria-hidden="true"></i>
                <NavLink to="/jobs">Jobs</NavLink>
            </div>

            <div className="nav-option">
                <i className="fa-solid fa-graduation-cap" aria-hidden="true"></i>
                <NavLink to="/students">Students</NavLink>
            </div>

            <div className="nav-option">
                <i className="fa-solid fa-image" aria-hidden="true"></i>
                <NavLink to="/gallery">Gallery</NavLink>
            </div>

            <div className="nav-option">
                <i className="fa-solid fa-calendar" aria-hidden="true"></i>
                <NavLink to="/events">Events</NavLink>
            </div>

            <div className="nav-option">
                <i className="fa-solid fa-seedling" aria-hidden="true"></i>
                <NavLink to="/farmers">Farmer Corner</NavLink>
            </div>

            <div className="nav-option">
                <i className="fa-solid fa-phone" aria-hidden="true"></i>
                <NavLink to="/contacts">Contacts</NavLink>
            </div>

            <div className="nav-option">
                <i className="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
                <NavLink to="/report-issue">Report Village Issue</NavLink>
            </div>
        </nav>
    );
}

export default Navbar;
