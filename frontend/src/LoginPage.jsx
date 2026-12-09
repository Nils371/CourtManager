import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getUserRoleFromToken, getDashboardPathForRole } from './api/client';
import './LoginPage.css';

function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setError(null);
        setIsLoading(true);

        try {
            const response = await api.post('/api/auth/login', { email, password });
            const receivedToken = response.data.token;
            localStorage.setItem('token', receivedToken);

            const role = getUserRoleFromToken(receivedToken);
            navigate(getDashboardPathForRole(role));
        } catch {
            setError('Login fehlgeschlagen. Bitte prüfe E-Mail und Passwort.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-card">
                <h1>Anmelden</h1>
                <p className="login-subtitle">
                    Verwalte deine Buchungen oder deine Sportanlage.
                </p>

                {error && <div className="login-error">{error}</div>}

                <form onSubmit={handleLogin} className="login-form">
                    <div className="login-field">
                        <label htmlFor="email">E-Mail</label>
                        <input
                            id="email"
                            type="email"
                            placeholder="name@beispiel.de"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div className="login-field">
                        <label htmlFor="password">Passwort</label>
                        <input
                            id="password"
                            type="password"
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button type="submit" className="login-submit" disabled={isLoading}>
                        {isLoading ? 'Wird angemeldet...' : 'Einloggen'}
                    </button>
                </form>

                <div className="login-footer">
                    <span>Nur schnell einen Platz buchen?</span>
                    <Link to="/facility/1">Zur öffentlichen Buchungsansicht →</Link>
                </div>
            </div>
        </div>
    );
}

export default LoginPage;