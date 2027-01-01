
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useRef } from "react";

const services = [
    {
        icon: "fa-seedling",
        title: "Farmer Corner",
        link: "/farmers"
    },
    {
        icon: "fa-briefcase",
        title: "Jobs & Opportunities",
        link: "/jobs"
    },
    {
        icon: "fa-graduation-cap",
        title: "Village Achievements",
        link: "/#village-achievements"
    },
    {
        icon: "fa-calendar-days",
        title: "Village Events",
        link: "/#upcoming-events"
    },
    {
        icon: "fa-circle-exclamation",
        title: "Report Village Issue",
        link: "/report-issue"
    }
];

function QuickAccess() {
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

    const handleClick = (event, link) => {
        if (!link.includes("#")) return;

        event.preventDefault();

        const sectionId = link.split("#")[1];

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

    return (
        <section className="quick-access" id="quick-access">
            <h2>Explore Our Village</h2>
            <p>Everything our village community needs in one place</p>

            <div className="service-grid">
                {services.map((service) => (
                    <Link
                        to={service.link}
                        className="service-card"
                        key={service.title}
                        onClick={(event) => handleClick(event, service.link)}
                    >
                        <i className={`fa-solid ${service.icon}`}></i>
                        <h3>{service.title}</h3>
                        <span>Explore →</span>
                    </Link>
                ))}
            </div>
        </section>
    );
}

export default QuickAccess;
