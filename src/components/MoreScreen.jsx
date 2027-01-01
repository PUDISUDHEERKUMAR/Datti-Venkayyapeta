import { Link } from "react-router-dom";
import { usePWAInstall } from "../context/InstallContext";
import "./MoreScreen.css";

const communityItems = [
    { path: "/students", icon: "fa-graduation-cap", label: "Students & Achievers", desc: "Celebrating our village pride", tone: "gold" },
    { path: "/events", icon: "fa-calendar-days", label: "Village Events", desc: "Schedules & celebrations", tone: "forest" },
    { path: "/contacts", icon: "fa-phone", label: "Contact Information", desc: "Emergency & public services", tone: "slate" }
];

const agricultureItems = [
    { path: "/farmers", icon: "fa-seedling", label: "Farmer Information", desc: "Crop news & mandi prices", tone: "green" },
    { path: "/weather", icon: "fa-cloud-sun", label: "Weather & Climate", desc: "Live conditions & 7-day forecast", tone: "gold" },
    { path: "/report-issue", icon: "fa-circle-exclamation", label: "Report Village Issue", desc: "Private submission with photo", tone: "danger" }
];

function MoreScreen() {
    const { canInstall, isInstalled, isAndroid, apkAvailable, apkUrl, promptInstall } =
        usePWAInstall();

    return (
        <main className="more-screen">
            <section className="more-group">
                <h3>Community</h3>
                <div className="more-list">
                    {communityItems.map((item) => (
                        <Link to={item.path} className="more-row" key={item.path}>
                            <span className={`more-row-icon ${item.tone}`} aria-hidden="true">
                                <i className={`fa-solid ${item.icon}`}></i>
                            </span>
                            <div className="more-row-text">
                                <strong>{item.label}</strong>
                                <span>{item.desc}</span>
                            </div>
                            <i className="fa-solid fa-chevron-right more-row-arrow" aria-hidden="true"></i>
                        </Link>
                    ))}
                </div>
            </section>

            <section className="more-group">
                <h3>Agriculture &amp; Services</h3>
                <div className="more-list">
                    {agricultureItems.map((item) => (
                        <Link to={item.path} className="more-row" key={item.path}>
                            <span className={`more-row-icon ${item.tone}`} aria-hidden="true">
                                <i className={`fa-solid ${item.icon}`}></i>
                            </span>
                            <div className="more-row-text">
                                <strong>{item.label}</strong>
                                <span>{item.desc}</span>
                            </div>
                            <i className="fa-solid fa-chevron-right more-row-arrow" aria-hidden="true"></i>
                        </Link>
                    ))}
                </div>
            </section>

            <section className="more-group">
                <h3>App &amp; Administration</h3>
                <div className="more-list">
                    {canInstall && (
                        <button
                            type="button"
                            className="more-row more-row-btn"
                            onClick={() => promptInstall()}
                        >
                            <span className="more-row-icon green" aria-hidden="true">
                                <i className="fa-solid fa-download"></i>
                            </span>
                            <div className="more-row-text">
                                <strong>Install App</strong>
                                <span>Add Mana Ooru Mana Balam to your device</span>
                            </div>
                            <i className="fa-solid fa-chevron-right more-row-arrow" aria-hidden="true"></i>
                        </button>
                    )}

                    {isInstalled && (
                        <div className="more-row static">
                            <span className="more-row-icon green" aria-hidden="true">
                                <i className="fa-solid fa-circle-check"></i>
                            </span>
                            <div className="more-row-text">
                                <strong>App Installed</strong>
                                <span>Running in standalone app mode</span>
                            </div>
                        </div>
                    )}

                    {isAndroid && apkAvailable && (
                        <a
                            href={apkUrl}
                            download="mana-ooru-mana-balam.apk"
                            className="more-row"
                        >
                            <span className="more-row-icon gold" aria-hidden="true">
                                <i className="fa-brands fa-android"></i>
                            </span>
                            <div className="more-row-text">
                                <strong>Download Android APK</strong>
                                <span>Install the signed release Android package</span>
                            </div>
                            <i className="fa-solid fa-chevron-right more-row-arrow" aria-hidden="true"></i>
                        </a>
                    )}

                    <Link to="/admin/login" className="more-row">
                        <span className="more-row-icon forest" aria-hidden="true">
                            <i className="fa-solid fa-user-shield"></i>
                        </span>
                        <div className="more-row-text">
                            <strong>Admin Console</strong>
                            <span>Authorized village administrators only</span>
                        </div>
                        <i className="fa-solid fa-chevron-right more-row-arrow" aria-hidden="true"></i>
                    </Link>
                </div>
            </section>

            <section className="more-about-card">
                <img src="/icons/pwa-192x192.png" alt="Mana Ooru Mana Balam" />
                <div>
                    <strong>Datti Venkayyapeta</strong>
                    <p>Badangi Mandal, Vizianagaram District, Andhra Pradesh</p>
                    <p className="more-about-links">
                        <a href="tel:+917032637775">+91 7032637775</a> ·{" "}
                        <a href="mailto:sudheerkumarpudi@gmail.com">Email</a>
                    </p>
                </div>
            </section>
        </main>
    );
}

export default MoreScreen;
