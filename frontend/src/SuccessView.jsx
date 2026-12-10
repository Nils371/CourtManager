import { useNavigate } from "react-router-dom";
import { getUserRoleFromToken, getDashboardPathForRole } from "./api/client";import './SuccessView.css';

function SuccessView() {
    const navigate = useNavigate();
    const userRole = getUserRoleFromToken();
    const isLoggedInUser = userRole !== null;

    return (
        <div style={{ textAlign: 'center', marginTop: '50px' }}>
            <div style={{ fontSize: '80px' }}>✅</div>

            <h1 style={{ color: '#2e7d32' }}>Buchung erfolgreich!</h1>

            <p style={{ fontSize: '18px', maxWidth: '500px', margin: '0 auto' }}>
                Vielen Dank für deine Buchung. Wir haben dir eine Bestätigung
                per E-Mail mit allen weiteren Details geschickt.
            </p>

            {isLoggedInUser ? (
                <button
                    className="dashboard-btn"
                    onClick={() => navigate(getDashboardPathForRole(userRole))}
                >
                    Zu deiner Buchungsübersicht
                </button>
            ) : (
                <button
                    className="dashboard-btn"
                    onClick={() => navigate("/facility/1")}
                >
                    Weitere Plätze buchen
                </button>
            )}
        </div>
    );
}
export default SuccessView;