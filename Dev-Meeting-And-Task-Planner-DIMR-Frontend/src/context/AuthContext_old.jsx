import React, { createContext, useContext, useState, useEffect } from 'react';
import apiClient from '../services/apiClient';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const normalizeUser = (rawUser) => {
        if (!rawUser || typeof rawUser !== 'object') return null;
        const normalized = { ...rawUser };

        if (!normalized.role) {
            if (Array.isArray(normalized.roles) && normalized.roles.length > 0) {
                normalized.role = normalized.roles[0];
            } else if (typeof normalized.roles === 'string') {
                normalized.role = normalized.roles;
            }
        }

        if (Array.isArray(normalized.role)) {
            normalized.role = normalized.role[0];
        }

        if (typeof normalized.role === 'string') {
            normalized.role = normalized.role.toUpperCase();
        }

        return normalized;
    };

    useEffect(() => {
        const storedUser = localStorage.getItem('user_data');
        console.log('AuthContext: Checking stored user data:', storedUser);
        if (storedUser && storedUser !== 'undefined' && storedUser !== 'null') {
            try {
                const parsed = JSON.parse(storedUser);
                const normalized = normalizeUser(parsed);
                console.log('AuthContext: Normalized user:', normalized);
                if (normalized) {
                    setUser(normalized);
                } else {
                    console.log('AuthContext: User data invalid, removing from storage');
                    localStorage.removeItem('user_data');
                }
            } catch (error) {
                console.error("AuthContext: Failed to parse user data from localStorage", error);
                localStorage.removeItem('user_data');
            }
        } else {
            console.log('AuthContext: No stored user data found');
        }
        setLoading(false);
    }, []);

    const login = async (email, password) => {
        console.log('AuthContext: Attempting login for:', email);
        try {
            const response = await apiClient.post('/auth/login', { email, password }, { withCredentials: true });
            const responseData = response.data || {};
            const rawUser = responseData.user || responseData.data?.user || responseData.data || responseData;
            console.log('AuthContext: Login response:', responseData);
            console.log('AuthContext: Raw user:', rawUser);
            const user = normalizeUser(rawUser);
            console.log('AuthContext: Normalized user:', user);

            if (!user) {
                console.warn('AuthContext: Login response shape unexpected:', responseData);
                return { success: false, message: 'Login failed. User data not returned.' };
            }

            localStorage.setItem('user_data', JSON.stringify(user));
            setUser(user);
            console.log('AuthContext: Login successful, user set:', user);
            return { success: true, user };
        } catch (error) {
            console.error("AuthContext: Login error:", error);
            let message = "Invalid credentials";
            if (!error.response) {
                message = "Secure Node (Backend) is unreachable. Please verify server status on port 8081.";
            } else if (error.response.data && error.response.data.message) {
                message = error.response.data.message;
            }
            return { success: false, message };
        }
    };

    const logout = async () => {
        try {
            await apiClient.post('/auth/logout', {});
        } catch (error) {
            console.error("Logout error on server:", error);
        }
        
        localStorage.removeItem('user_data');
        setUser(null);
        window.location.href = '/login';
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

