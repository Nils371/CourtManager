import {useEffect, useState} from "react";
import api from "../api/client";

export const useCourts = (facilityId) => {
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState({type: '', text: ''});
    const [courts, setCourts] = useState([]);

    useEffect (() => {
        if (facilityId) {
            setIsLoading(true);
            fetchCourts(facilityId)
                .finally(() => setIsLoading(false));
        } else {
            setCourts([]);
        }
    }, [facilityId]);

    const fetchCourts = async (facilityId) => {
        try {
            const response = await api.get(`/api/facilities/${facilityId}/courts`);
            setCourts(response.data);
        } catch (error) {
            setMessage({type: 'error', text: 'Courts der ausgewählten Anlage konnten nicht geladen werden'});
        }
    }

    const handleCreateCourt = async (courtData) => {
        setMessage({type: '' , text: ''})

        try{
            const payload = {
                facilityId: facilityId,
                name: courtData.name,
                isIndoor: courtData.isIndoor,
                hourlyRate: parseFloat(String(courtData.hourlyRate).replace(',', '.'))
            };
            const response = await api.post('/api/courts', payload);

            setCourts(prev => [...prev, response.data]);
            setMessage({ type: 'success', text: 'Neuer Platz erfolgreich angelegt!' });

            return true;
        } catch(error) {
            const errorMsg = error.response?.data?.message || "Fehler beim Erstellen des Platzes"
            setMessage({type: 'error', text: errorMsg});
            return false;
        }
    }


    const handleDeleteCourt = async (courtId) => {
        try {
            await api.delete(`/api/courts/${courtId}`);

            setCourts(prevCourts => prevCourts.filter(court => court.id !== courtId));
            setMessage({ type: 'success', text: 'Platz erfolgreich gelöscht!' });

            return true;
        } catch (error) {
            const errorMsg = error.response?.data?.message || "Fehler beim Löschen des Platzes"
            setMessage({type: 'error', text: errorMsg});

            return false;
        }
    };

    return { courts, isLoading, message, handleCreateCourt, handleDeleteCourt };
}


