import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./adminlogin.css";

const API_URL =
    import.meta.env.VITE_API_URL || "https://datti-venkayyapeta.onrender.com";

function AdminLogin() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/api/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    username: username.trim(),
                    password
                })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Invalid username or password.");
            }

            sessionStorage.setItem("adminToken", data.token);
            sessionStorage.setItem("adminLoggedIn", "true");
            sessionStorage.setItem("adminUser", JSON.stringify(data.admin));

            navigate("/admin");

        } catch (err) {
            setError(err.message || "Unable to connect to server.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="admin-login-page">
            <div className="admin-login-card">
                <div className="admin-login-brand">
                    <img
                        src="/images/logo.png"
                        alt="Datti Venkayyapeta"
                        className="admin-login-logo"
                    />
                    <div className="admin-login-heading">
                        <span className="admin-login-badge">
                            Village Administration Portal
                        </span>
                        <h1>Admin Login</h1>
                        <p>Sign in to manage Datti Venkayyapeta village content.</p>
                    </div>
                </div>

                <form className="admin-login-form" onSubmit={handleLogin}>
                    <div className="admin-login-field">
                        <label htmlFor="admin-username">Username</label>
                        <div className="admin-login-input-wrap">
                            <i className="fa-solid fa-user" aria-hidden="true"></i>
                            <input
                                id="admin-username"
                                type="text"
                                placeholder="Enter username"
                                value={username}
                                onChange={(e) => {
                                    setUsername(e.target.value);
                                    setError("");
                                }}
                                autoComplete="username"
                                required
                                disabled={loading}
                            />
                        </div>
                    </div>

                    <div className="admin-login-field">
                        <label htmlFor="admin-password">Password</label>
                        <div className="admin-login-input-wrap">
                            <i className="fa-solid fa-lock" aria-hidden="true"></i>
                            <input
                                id="admin-password"
                                type={showPassword ? "text" : "password"}
                                placeholder="Enter password"
                                value={password}
                                onChange={(e) => {
                                    setPassword(e.target.value);
                                    setError("");
                                }}
                                autoComplete="current-password"
                                required
                                disabled={loading}
                            />
                            <button
                                type="button"
                                className="admin-login-toggle-pw"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                tabIndex={-1}
                            >
                                <i
                                    className={`fa-solid ${showPassword ? "fa-eye-slash" : "fa-eye"}`}
                                    aria-hidden="true"
                                ></i>
                            </button>
                        </div>
                    </div>

                    {error && (
                        <div className="login-error" role="alert">
                            <i className="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
                            <span>{error}</span>
                        </div>
                    )}

                    <button
                        type="submit"
                        className="admin-login-submit"
                        disabled={loading}
                    >
                        {loading ? (
                            <>
                                <i className="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
                                <span>Signing in...</span>
                            </>
                        ) : (
                            <>
                                <span>Sign In</span>
                                <i className="fa-solid fa-arrow-right" aria-hidden="true"></i>
                            </>
                        )}
                    </button>
                </form>

                <div className="admin-login-footer">
                    <Link to="/" className="admin-login-back">
                        <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
                        <span>Back to public website</span>
                    </Link>
                </div>
            </div>
        </div>
    );
}

export default AdminLogin;
