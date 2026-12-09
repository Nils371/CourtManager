import { Link, useNavigate } from 'react-router-dom';
import { getUserRoleFromToken, getDashboardPathForRole } from '../api/client';
import './Navbar.css';

function Navbar() {
    const navigate = useNavigate();
    const token = localStorage.getItem('token');
    const role = getUserRoleFromToken(token);

    const handleLogout = () => {
        localStorage.removeItem('token');
        navigate('/');
    };

    return (
        <header className="cm-navbar">
            <div className="cm-navbar-inner">
                <Link to="/facility/1" className="cm-brand">
                    CourtManager
                </Link>

                <nav className="cm-nav-links">
                    <Link to="/facility/1" className="cm-nav-link">
                        Plätze buchen
                    </Link>

                    {token ? (
                        <>
                            <Link to={getDashboardPathForRole(role)} className="cm-nav-link">
                                {role === 'OWNER' || role === 'ADMIN' ? 'Betreiber-Bereich' : 'Meine Buchungen'}
                            </Link>
                            <button onClick={handleLogout} className="cm-nav-btn-outline">
                                Abmelden
                            </button>
                        </>
                    ) : (
                        <Link to="/" className="cm-nav-btn-primary">
                            Anmelden
                        </Link>
                    )}
                </nav>
            </div>
        </header>
    );
}

export default Navbar;