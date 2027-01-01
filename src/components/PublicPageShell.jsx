import Header from "./header";
import Navbar from "./Navbar";
import Footer from "./footer";
import BackButton from "./BackButton";

function PublicPageShell({ fallback = "/", children }) {
    return (
        <>
            <div className="site-header">
                <Header />
                <Navbar />
            </div>

            <div className="public-inner-shell">
                <BackButton fallback={fallback} />
                {children}
            </div>

            <Footer />
        </>
    );
}

export default PublicPageShell;
