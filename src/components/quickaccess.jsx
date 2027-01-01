import { Link } from "react-router-dom";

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
        link: "/students"
    },
    {
        icon: "fa-images",
        title: "Village Gallery",
        link: "/gallery"
    },
    {
        icon: "fa-newspaper",
        title: "Village News",
        link: "/news"
    },
    {
        icon: "fa-calendar-days",
        title: "Village Events",
        link: "/events"
    },
    {
        icon: "fa-phone",
        title: "Emergency Contacts",
        link: "/contacts"
    },
    {
        icon: "fa-circle-exclamation",
        title: "Report Village Issue",
        link: "/report-issue"
    }
];

function QuickAccess() {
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
                    >
                        <i className={`fa-solid ${service.icon}`} aria-hidden="true"></i>
                        <h3>{service.title}</h3>
                        <span>Explore →</span>
                    </Link>
                ))}
            </div>
        </section>
    );
}

export default QuickAccess;
