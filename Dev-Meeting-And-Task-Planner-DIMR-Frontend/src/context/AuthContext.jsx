import React, { createContext, useContext, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCurrentUser, loginUser, logoutUser } from '../store/slices/authSlice';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const dispatch = useDispatch();
    const { user, loading } = useSelector((state) => state.auth);

    useEffect(() => {
        const currentPath = window.location.pathname;
        const isLoginPage = currentPath === '/' || currentPath.includes('/login');
        if (isLoginPage) {
            return;
        }
        dispatch(fetchCurrentUser());
    }, [dispatch]);

    const login = async (email, password) => {
        const result = await dispatch(loginUser({ email, password }));
        if (loginUser.fulfilled.match(result)) {
            return { success: true, user: result.payload };
        } else {
            let message = "Invalid credentials";
            let errors = null;
            const errorPayload = result.payload;
            
            if (errorPayload) {
                message = errorPayload.message || message;
                errors = errorPayload.data;
            }
            
            return { success: false, message, errors };
        }
    };

    const logout = async () => {
        await dispatch(logoutUser());
        window.location.href = '/login';
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
};
