
import GlobalSearch from "./GlobalSearch";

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
        </header>
    );
}

export default Header;
