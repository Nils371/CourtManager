import { useState } from "react";

const EMPTY_FORM = {
    name: '',
    openingTime: '08:00',
    closingTime: '22:00',
    hasShower: false,
    hasChangingRoom: false,
    hasToilet: false,
    hasSnackBar: false
};

const TWENTY_FOUR_HOURS = Array.from({ length: 24 }, (_, i) =>
    i.toString().padStart(2, '0').concat(':00')
);

const formatTime = (timeString) => {
    if (!timeString) return '';
    return timeString.substring(0, 5); // Macht aus "08:00:00" -> "08:00"
};

const FacilityManagement = ({
                                selectedFacility,
                                isLoading,
                                createFacility,
                                updateFacility,
                                deleteFacility
                            }) => {
    const [viewMode, setViewMode] = useState('list');
    const [formData, setFormData] = useState(EMPTY_FORM);

    const handleStartCreate = () => {
        setFormData(EMPTY_FORM);
        setViewMode('create');
    };

    const handleStartEdit = () => {
        if (!selectedFacility) return;
        setFormData({
            name: selectedFacility.name || '',
            openingTime: formatTime(selectedFacility.openingTime) || '08:00',
            closingTime: formatTime(selectedFacility.closingTime) || '22:00',
            hasShower: !!selectedFacility.hasShower,
            hasChangingRoom: !!selectedFacility.hasChangingRoom,
            hasToilet: !!selectedFacility.hasToilet,
            hasSnackBar: !!selectedFacility.hasSnackBar
        });
        setViewMode('edit');
    };

    const handleCancel = () => {
        setViewMode('list');
    };

    // --- AKTIONEN (Submit & Delete) ---
    const handleSubmit = async (e) => {
        e.preventDefault();

        const payload = {
            name: formData.name,
            openingTime: formData.openingTime,
            closingTime: formData.closingTime,
            hasShower: formData.hasShower,
            hasChangingRoom: formData.hasChangingRoom,
            hasToilet: formData.hasToilet,
            hasSnackBar: formData.hasSnackBar
        };

        let result;
        if (viewMode === 'create') {
            result = await createFacility(payload);
        } else {
            result = await updateFacility(selectedFacility.id, payload);
        }

        if (result) {
            setViewMode('list');
        }
    };

    const handleDeleteClick = async () => {
        if (!selectedFacility) return;

        const confirmed = window.confirm(
            `Möchtest du die Anlage "${selectedFacility.name}" wirklich unwiderruflich löschen?`
        );
        if (confirmed) {
            await deleteFacility(selectedFacility.id);
        }
    };

    return (
        <div className="settings-wrapper">
            {/* Fall A: LESE-MODUS */}
            {viewMode === 'list' ? (
                <div className="settings-section">
                    <div className="dashboard-header">
                        <h3 className="section-title">Anlagenverwaltung</h3>
                        <button className="btn-primary" onClick={handleStartCreate}>
                            + Neue Anlage
                        </button>
                    </div>

                    {/* Unterfall A1: Noch keine Anlage vorhanden */}
                    {!selectedFacility ? (
                        <div className="no-facility-message">
                            <p>Du hast aktuell noch keine Anlage angelegt.</p>
                            <button className="btn-primary" onClick={handleStartCreate}>
                                + Erste Anlage erstellen
                            </button>
                        </div>
                    ) : (
                        /* Unterfall A2: Ausgewählte Anlage anzeigen */
                        <>
                            <div className="settings-info">
                                <div className="info-group full-width">
                                    <label>Name der Anlage</label>
                                    <p className="fw-500">{selectedFacility.name}</p>
                                </div>
                                <div className="info-group half-width">
                                    <label>Öffnungszeiten</label>
                                    <p>
                                        {formatTime(selectedFacility.openingTime)} - {formatTime(selectedFacility.closingTime)} Uhr
                                    </p>
                                </div>
                                <div className="info-group full-width">
                                    <label className="mb-8">Ausstattung</label>
                                    <div className="amenities-container">
                                        {selectedFacility.hasShower && <span>🚿 Dusche</span>}
                                        {selectedFacility.hasChangingRoom && <span>👕 Umkleide</span>}
                                        {selectedFacility.hasToilet && <span>🚽 Toilette</span>}
                                        {selectedFacility.hasSnackBar && <span>☕ Snackbar</span>}
                                        {!selectedFacility.hasShower &&
                                            !selectedFacility.hasChangingRoom &&
                                            !selectedFacility.hasToilet &&
                                            !selectedFacility.hasSnackBar && (
                                                <span className="text-muted">
                                                    Keine spezielle Ausstattung angegeben
                                                </span>
                                            )}
                                    </div>
                                </div>
                            </div>

                            <div className="form-actions">
                                <button className="btn-primary" onClick={handleStartEdit}>
                                    Daten bearbeiten
                                </button>
                                <button
                                    className="btn-danger"
                                    onClick={handleDeleteClick}
                                    disabled={isLoading}
                                >
                                    Anlage löschen
                                </button>
                            </div>
                        </>
                    )}
                </div>
            ) : (
                /* FALL B: FORMULAR-MODUS */
                <div className="settings-section">
                    <h3 className="section-title">
                        {viewMode === 'create' ? 'Neue Anlage anlegen' : 'Anlagendaten bearbeiten'}
                    </h3>

                    <form onSubmit={handleSubmit} className="settings-form">
                        <div className="form-group form-row-full">
                            <label htmlFor="facilityName">Name der Anlage:</label>
                            <input
                                type="text"
                                id="facilityName"
                                className="input-field"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                required
                            />
                        </div>

                        <div className="form-row-split">
                            <div className="form-group form-col">
                                <label htmlFor="openingTime">Öffnungszeit:</label>
                                <select
                                    id="openingTime"
                                    value={formData.openingTime}
                                    onChange={(e) => setFormData({ ...formData, openingTime: e.target.value })}
                                    className="input-field"
                                >
                                    {TWENTY_FOUR_HOURS.map((hour) => (
                                        <option key={hour} value={hour}>
                                            {hour}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-group form-col">
                                <label htmlFor="closingTime">Schließzeit:</label>
                                <select
                                    id="closingTime"
                                    value={formData.closingTime}
                                    onChange={(e) => setFormData({ ...formData, closingTime: e.target.value })}
                                    className="input-field"
                                >
                                    {TWENTY_FOUR_HOURS.map((hour) => (
                                        <option key={hour} value={hour}>
                                            {hour}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="form-checkbox-group">
                            <label className="form-checkbox-label-main">Ausstattung:</label>
                            <div className="form-checkbox-container">
                                <label className="form-checkbox-item">
                                    <input
                                        type="checkbox"
                                        checked={formData.hasShower}
                                        onChange={(e) => setFormData({ ...formData, hasShower: e.target.checked })}
                                    />
                                    Dusche
                                </label>
                                <label className="form-checkbox-item">
                                    <input
                                        type="checkbox"
                                        checked={formData.hasChangingRoom}
                                        onChange={(e) => setFormData({ ...formData, hasChangingRoom: e.target.checked })}
                                    />
                                    Umkleide
                                </label>
                                <label className="form-checkbox-item">
                                    <input
                                        type="checkbox"
                                        checked={formData.hasToilet}
                                        onChange={(e) => setFormData({ ...formData, hasToilet: e.target.checked })}
                                    />
                                    Toilette
                                </label>
                                <label className="form-checkbox-item">
                                    <input
                                        type="checkbox"
                                        checked={formData.hasSnackBar}
                                        onChange={(e) => setFormData({ ...formData, hasSnackBar: e.target.checked })}
                                    />
                                    Snackbar
                                </label>
                            </div>
                        </div>

                        <div className="form-actions">
                            <button type="button" className="btn-secondary" onClick={handleCancel}>
                                Abbrechen
                            </button>
                            <button type="submit" className="btn-primary" disabled={isLoading}>
                                {isLoading
                                    ? 'Speichere...'
                                    : viewMode === 'create'
                                        ? 'Anlage erstellen'
                                        : 'Änderungen speichern'}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
};

export default FacilityManagement;