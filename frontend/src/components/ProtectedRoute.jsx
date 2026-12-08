import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, requiredRole }) {
  const { token, role, authReady } = useAuth();

  if (!authReady) {
    return (
      <div className="page-container card loading-state" role="status">
        Restoring session...
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (requiredRole && role !== requiredRole) {
    return <Navigate to={role === 'doctor' ? '/doctor' : '/my-appointments'} replace />;
  }

  return children;
}
