import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL;

export default function Login() {
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const onSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const res = await fetch(`${API_URL}/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ email, password }),
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.message || "Login failed");
                return;
            }

            // Cookie is set by the server — nothing to save here
            navigate("/admin");
        } catch {
            setError("Network error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={styles.wrap}>
            <form style={styles.card} onSubmit={onSubmit}>
                <h1 style={styles.title}>Admin Login</h1>

                <label style={styles.label}>Email</label>
                <input
                    style={styles.input}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />

                <label style={styles.label}>Password</label>
                <input
                    style={styles.input}
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                />

                {error && <div style={styles.error}>{error}</div>}

                <button style={styles.button} type="submit" disabled={loading}>
                    {loading ? "Signing in..." : "Login"}
                </button>

                <div style={styles.foot}>
                    No account? <Link to="/register">Register</Link>
                </div>
            </form>
        </div>
    );
}

const styles = {
    wrap: {
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0f172a",
    },
    card: {
        width: 320,
        padding: 24,
        background: "#fff",
        borderRadius: 8,
        display: "flex",
        flexDirection: "column",
        gap: 8,
        boxShadow: "0 10px 30px rgba(0,0,0,.2)",
    },
    title: { margin: 0, marginBottom: 12, fontSize: 20, color: "#0f172a" },
    label: { fontSize: 13, color: "#334155", marginTop: 6 },
    input: {
        padding: "8px 10px",
        border: "1px solid #cbd5e1",
        borderRadius: 6,
        fontSize: 14,
    },
    button: {
        marginTop: 12,
        padding: "10px 12px",
        background: "#2563eb",
        color: "#fff",
        border: "none",
        borderRadius: 6,
        cursor: "pointer",
        fontSize: 14,
    },
    error: {
        color: "#b91c1c",
        background: "#fee2e2",
        padding: "6px 8px",
        borderRadius: 6,
        fontSize: 13,
        marginTop: 6,
    },
    foot: {
        marginTop: 12,
        fontSize: 13,
        color: "#475569",
        textAlign: "center",
    },
};
