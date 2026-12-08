import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  function linkClass(path) {
    return location.pathname === path ? 'nav-link nav-link-active' : 'nav-link';
  }

  const brandTarget = !token ? '/' : role === 'doctor' ? '/doctor' : '/my-appointments';

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={brandTarget} className="navbar-brand">
          <span className="brand-dot" aria-hidden="true" />
          <span>MediSlot</span>
        </Link>

        <nav className="navbar-links" aria-label="Main navigation">
          {!token && (
            <Link to="/" className={linkClass('/')}>
              Login
            </Link>
          )}

          {token && role === 'doctor' && (
            <Link to="/doctor" className={linkClass('/doctor')}>
              Doctor Panel
            </Link>
          )}

          {token && role !== 'doctor' && (
            <>
              <Link to="/book" className={linkClass('/book')}>
                Book Appointment
              </Link>
              <Link to="/my-appointments" className={linkClass('/my-appointments')}>
                My Appointments
              </Link>
            </>
          )}
        </nav>

        {token && (
          <div className="navbar-user">
            <span className="user-pill">
              {user?.name || 'User'} <small>({role})</small>
            </span>
            <button type="button" className="btn btn-outline-light btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
