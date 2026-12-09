import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import LoginPage from './LoginPage.jsx';
import PublicBookingView from './PublicBookingView.jsx';
import CheckoutView from './CheckoutView.jsx';
import SuccessView from './SuccessView.jsx';
import CustomerDashboard from './CustomerDashboard.jsx';
import OwnerDashboard from './OwnerDashboard/OwnerDashboard.jsx';

function App() {
    return (
        <>
            <Navbar />
            <Routes>
                <Route path="/" element={<LoginPage />} />
                <Route path="/facility/:facilityId" element={<PublicBookingView />} />
                <Route path="/checkout" element={<CheckoutView />} />
                <Route path="/success" element={<SuccessView />} />
                <Route path="/dashboard" element={<CustomerDashboard />} />
                <Route path="/owner-dashboard" element={<OwnerDashboard />} />
            </Routes>
        </>
    );
}

export default App;