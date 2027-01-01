
import { Link } from "react-router-dom";
import GlobalSearch from "./GlobalSearch";
import InstallAppButton from "./InstallAppButton";

function Header() {
    return (
        <header>
            <div className="logo">
                <img
                    src="/images/logo.png"
                    alt="Datti Venkayyapeta Logo"
                />
            </div>

            <GlobalSearch />

            <div className="header-actions">
                <InstallAppButton />

                <Link
                    to="/admin/login"
                    className="admin-console-link"
                    aria-label="Open Admin Console Login"
                >
                    <i className="fa-solid fa-user-shield" aria-hidden="true"></i>
                    <span>Admin Console</span>
                </Link>
            </div>
        </header>
    );
}

export default Header;
