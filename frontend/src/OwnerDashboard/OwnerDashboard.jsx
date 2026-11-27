import {useState} from "react";
import {useNavigate} from "react-router-dom";
import './OwnerDashboard.css';
import FacilityManagement from "./FacilityManagement.jsx";
import FacilitySchedule from "./FacilitySchedule.jsx";
import {useFacilities} from "../hooks/useFacilities.js";
import CourtManagement from "./CourtManagement.jsx";

function OwnerDashboard() {
    const navigate = useNavigate();

    const {isInitialLoad, isSubmitting, message, facilities, selectedFacility,
        setSelectedFacility, updateFacility,
        deleteFacility, createFacility} = useFacilities();
    const [activeTab, setActiveTab] = useState('schedule');

    return (
        <div className="dashboard-container">
            {/* LINKE SPALTE: Sidebar */}
            <aside className="dashboard-sidebar">
                <h2>Betreiber-Bereich</h2>
                {facilities.length > 1 && (
                    <select
                        value={selectedFacility ? selectedFacility.id : ''}
                        onChange={(e) => {
                            const facilityId = e.target.value;
                            const facility = facilities.find(facility => facility.id === Number(facilityId));
                            setSelectedFacility(facility);
                        }}
                    >
                        {facilities.map(facility => (
                            <option
                                key={facility.id}
                                value={facility.id}
                            >
                                {facility.name}
                            </option>
                        ))}
                    </select>
                )}
                <nav>
                    <button
                        className={`sidebar-btn ${activeTab === 'schedule' ? 'active' : ''}`}
                        onClick={() => setActiveTab('schedule')}
                    >
                        Wochenplan
                    </button>
                    <button
                        className={`sidebar-btn ${activeTab === 'courts' ? 'active' : ''}`}
                        onClick={() => setActiveTab('courts')}
                    >
                        Platzverwaltung
                    </button>
                    <button
                        className={`sidebar-btn ${activeTab === 'settings' ? 'active' : ''}`}
                        onClick={() => setActiveTab('settings')}
                    >
                        Anlagenverwaltung
                    </button>
                </nav>
                <button className="logout-btn" onClick={() => { localStorage.removeItem('token'); navigate('/'); }}>
                    Abmelden
                </button>
            </aside>

            {/* RECHTE SPALTE: Hauptinhalt */}
            <main className="dashboard-main">
                {message.text && (
                    <div className={`message ${message.type}`}>
                        {message.text}
                    </div>
                )}
                {isInitialLoad ? (
                    <div className="loading">Laden...</div>
                ) : (
                    <>
                        {activeTab === 'settings' && (
                            <FacilityManagement
                                facilities={facilities}
                                selectedFacility={selectedFacility}
                                isLoading={isSubmitting}
                                createFacility={createFacility}
                                updateFacility={updateFacility}
                                deleteFacility={deleteFacility}
                                setSelectedFacility={setSelectedFacility}
                            />
                        )}
                        {selectedFacility ? (
                            <>
                                {activeTab === 'schedule' && (
                                    <FacilitySchedule facility={selectedFacility} />
                                )}
                                {activeTab === 'courts' && (
                                    <CourtManagement facility={selectedFacility} />
                                )}
                            </>
                        ) : (
                            <>
                                {activeTab !== 'settings' && (
                                    <div className="no-facility-message">
                                        <p>Keine Anlage ausgewählt. Bitte wählen Sie eine Anlage aus oder erstellen Sie eine neue unter der Anlagenverwaltung.</p>
                                    </div>
                                )}
                            </>
                        )}
                    </>
                )}
            </main>
        </div>
    );
}
export default OwnerDashboard;