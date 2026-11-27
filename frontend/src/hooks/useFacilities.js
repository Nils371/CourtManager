import {useEffect, useState} from "react";
import axios from "axios";
import {useNavigate} from "react-router-dom";

export const useFacilities = () => {
    const navigate = useNavigate();

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isInitialLoad, setIsInitialLoad] = useState(true);
    const [message, setMessage] = useState({type: '', text: ''});
    const [facilities, setFacilities] = useState([]);
    const [selectedFacility, setSelectedFacility] = useState(null);

    useEffect (() => {
        const token = localStorage.getItem('token');
        if(!token) {
            navigate('/');
            return;
        }
        fetchFacilities()
    }, [navigate]);

    const fetchFacilities = async () => {
        try {
            setIsInitialLoad(true);

            const token = localStorage.getItem('token');
            const response = await axios.get('http://localhost:8080/api/facilities/my', {
                headers: {Authorization: `Bearer ${token}`}
            });
            setFacilities(response.data);

            if (response.data.length > 0) {
                const firstFacility = response.data[0];
                setSelectedFacility(firstFacility);
            }
        } catch (error) {
            setMessage({type: 'error', text: 'Anlagen konnten nicht geladen werden'});
        } finally {
            setIsInitialLoad(false);
        }
    };

    const updateFacility = async (facilityId, payload) => {
        setIsSubmitting(true);
        setMessage({ type: '', text: '' });

        try {
            const token = localStorage.getItem('token');
            const response = await axios.put(`http://localhost:8080/api/facilities/${facilityId}`, payload, {
                headers: {Authorization: `Bearer ${token}`}
            });
            setMessage({ type: 'success', text: 'Anlage erfolgreich aktualisiert!' });
            setFacilities(prev => prev.map( facility =>
                facilityId === facility.id ? response.data : facility )
            );

            if(selectedFacility?.id === facilityId) {
                setSelectedFacility(response.data);
            }

            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.message || "Fehler beim Aktualisieren der Anlage"
            setMessage({type: 'error', text: errorMsg});
        } finally {
            setIsSubmitting(false);
        }
    }

    const deleteFacility = async (facilityId) => {
        setIsSubmitting(true);
        setMessage({ type: '', text: '' });

        try {
            const token = localStorage.getItem('token');
            await axios.delete(`http://localhost:8080/api/facilities/${facilityId}`,{
                headers: {Authorization: `Bearer ${token}`}
            });
            setMessage({ type: 'success', text: 'Anlage erfolgreich gelöscht!' });

            const updated = facilities.filter(facility => facility.id !== facilityId);
            setFacilities(updated);

            if (selectedFacility?.id === facilityId) {
                setSelectedFacility(updated.length > 0 ? updated[0] : null);
            }

            return true;
        } catch (error) {
            const errorMsg = error.response?.data?.message || "Fehler beim Löschen der Anlage"
            setMessage({type: 'error', text: errorMsg});
            return false;
        } finally {
            setIsSubmitting(false);
        }
    }

    const createFacility = async (facilityData) => {
        setIsSubmitting(true);
        setMessage({type: '' , text: ''})

        try{
            const token = localStorage.getItem('token');
            const payload = {
                name : facilityData.name,
                openingTime : facilityData.openingTime,
                closingTime : facilityData.closingTime,
                hasShower : facilityData.hasShower,
                hasChangingRoom : facilityData.hasChangingRoom,
                hasToilet : facilityData.hasToilet,
                hasSnackBar : facilityData.hasSnackBar
            };
            const response = await axios.post('http://localhost:8080/api/facilities', payload, {
                headers: {Authorization: `Bearer ${token}`}
            })

            setFacilities(prev => [...prev, response.data]);
            setMessage({ type: 'success', text: 'Neue Anlage erfolgreich angelegt!' });
            if(selectedFacility === null) {
                setSelectedFacility(response.data)
            }

            return response.data;
        } catch(error) {
            const errorMsg = error.response?.data?.message || "Fehler beim Erstellen der Anlage"
            setMessage({type: 'error', text: errorMsg});
        } finally {
            setIsSubmitting(false);
        }
    }

    return ( {
        isInitialLoad,
        isSubmitting,
        message,
        facilities,
        selectedFacility,
        setSelectedFacility,
        fetchFacilities,
        updateFacility,
        deleteFacility,
        createFacility
    });
}
