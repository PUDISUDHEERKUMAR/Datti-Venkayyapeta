import AppShell from "./AppShell";

function PublicPageShell({ title = "", fallback = "/", children }) {
    return (
        <AppShell title={title} backFallback={fallback}>
            <div className="public-inner-shell">
                {children}
            </div>
        </AppShell>
    );
}

export default PublicPageShell;
