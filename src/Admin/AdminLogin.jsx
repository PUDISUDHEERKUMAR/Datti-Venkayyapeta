
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./adminlogin.css";

const API_URL =
    import.meta.env.VITE_API_URL || "https://datti-venkayyapeta.onrender.com";

function AdminLogin() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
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

                <h1>Admin Login</h1>
                <p>Mana Ooru Mana Balam</p>

                <form onSubmit={handleLogin}>

                    <div>
                        <label htmlFor="admin-username">
                            Username
                        </label>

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

                    <div>
                        <label htmlFor="admin-password">
                            Password
                        </label>

                        <input
                            id="admin-password"
                            type="password"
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
                    </div>

                    {error && (
                        <p className="login-error" role="alert">
                            {error}
                        </p>
                    )}

                    <button type="submit" disabled={loading}>
                        {loading ? "Logging in..." : "Login"}
                    </button>

                </form>

            </div>
        </div>
    );
}

export default AdminLogin;
