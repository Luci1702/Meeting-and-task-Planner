import { Navigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, allowedRoles }) => {
    const { user, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return (
            <div className="d-flex align-items-center justify-content-center min-vh-100 bg-light">
                <div className="d-flex flex-column align-items-center gap-4">
                    <div className="spinner-border text-primary w-12 h-12" role="status">
                        <span className="visually-hidden">Loading...</span>
                    </div>
                    <p className="small fw-bold text-secondary text-uppercase tracking-widest mb-0">Verifying Authorization...</p>
                </div>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    const userRole = Array.isArray(user?.role)
        ? user.role[0]?.toString().toUpperCase()
        : user?.role?.toString().toUpperCase();

    if (allowedRoles && !allowedRoles.includes(userRole)) {
        // Redirect to their specific dashboard based on their role
        const dashboard = userRole?.includes('COLLECTOR') ? '/dashboard/collector' : 
                         userRole?.includes('ORGANIZER') ? '/dashboard/organizer' : 
                         '/dashboard/employee';
        return <Navigate to={dashboard} replace />;
    }

    return children || <Outlet />;
};

export default ProtectedRoute;
