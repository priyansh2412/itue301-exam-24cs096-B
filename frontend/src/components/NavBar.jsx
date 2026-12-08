import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="nav-links">
        <span className="nav-brand">MediSlot Clinic</span>
        {!token && <Link to="/">Login</Link>}
        {token && role === 'patient' && (
          <>
            <Link to="/book">Book Appointment</Link>
            <Link to="/my-appointments">My Appointments</Link>
          </>
        )}
        {token && role === 'doctor' && (
          <>
            <Link to="/doctor">Doctor Panel</Link>
            <Link to="/book">Book Appointment</Link>
            <Link to="/my-appointments">My Appointments</Link>
          </>
        )}
      </div>

      {token && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span>
            {user?.name} ({role})
          </span>
          <button type="button" className="btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      )}
    </header>
  );
}
