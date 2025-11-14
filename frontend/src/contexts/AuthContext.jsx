import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import digilockerApi from '../services/digilockerApi';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('token'));

  useEffect(() => {
    const initializeAuth = async () => {
      const savedToken = localStorage.getItem('token');
      if (savedToken) {
        try {
          api.defaults.headers.common['Authorization'] = `Bearer ${savedToken}`;
          const response = await api.get('/auth/profile');
          setUser(response.data.data.user);
          setToken(savedToken);
        } catch (error) {
          console.error('Token verification failed:', error);
          localStorage.removeItem('token');
          delete api.defaults.headers.common['Authorization'];
          setToken(null);
          setUser(null);
        }
      }
      setLoading(false);
    };

    initializeAuth();
  }, []);

  const setAuthData = (userData, newToken, newRefreshToken) => {
    localStorage.setItem('token', newToken);
    api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
    setToken(newToken);
    setUser(userData);
  };

  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      
      if (response.data.requiresTwoFactor) {
        return {
          success: true,
          requiresTwoFactor: true,
          email: response.data.email,
          message: response.data.message
        };
      }
      
      if (response.data.requiresVerification) {
        return {
          success: true,
          requiresVerification: true,
          email: email,
          message: response.data.message
        };
      }
      
      const { token: newToken, user: userData, refreshToken } = response.data.data;
      setAuthData(userData, newToken, refreshToken); 
      
      return { success: true, user: userData };
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Login failed');
    }
  };

  const register = async (userData) => {
    try {
      const response = await api.post('/auth/register', userData);
      return {
        success: true,
        message: response.data.message,
        requiresVerification: true,
        email: userData.email
      };
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Registration failed');
    }
  };

  const verifyOTP = async (email, otp, type = 'login') => {
    try {
      const response = await api.post('/auth/verify-otp', { email, otp, type });
      
      if (type === 'login' && response.data.data?.token) {
        const { token: newToken, user: userData, refreshToken } = response.data.data;
        setAuthData(userData, newToken, refreshToken);
        return { success: true, user: userData, message: response.data.message };
      }

      // --- THIS IS THE FIX ---
      if (type === 'password_reset' && response.data.data?.resetToken) {
        // Pass the data object containing the resetToken back to the page
        return { success: true, message: response.data.message, data: response.data.data };
      }
      // --- END OF FIX ---
      
      // Registration OTP verification
      return { success: true, message: response.data.message };
    } catch (error) {
      throw new Error(error.response?.data?.message || 'OTP verification failed');
    }
  };

  const requestOTP = async (email, type = 'login') => {
    try {
      const response = await api.post('/auth/request-otp', { email, type });
      return { success: true, message: response.data.message };
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to send OTP');
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('token');
      delete api.defaults.headers.common['Authorization'];
      setToken(null);
      setUser(null);
    }
  };

  const verifyDigilocker = async (digilockerData) => {
    try {
      const response = await digilockerApi.verifyDigilocker(digilockerData);
      if (user) {
        setUser(prev => ({
          ...prev,
          digilockerVerified: true,
          isVerified: true 
        }));
      }
      return { success: true, message: response.message, data: response.data };
    } catch (error) {
      throw new Error(error.message);
    }
  };

  const verifyFace = async (faceImage, descriptor) => {
    try {
      const response = await digilockerApi.registerFace(faceImage, descriptor);
      
      if (user && response.data?.verified) {
        setUser(prev => ({
          ...prev,
          faceVerified: true,
          isVerified: true 
        }));
      }
      
      return { success: true, message: response.message, data: response.data };
    } catch (error) {
      throw new Error(error.message);
    }
  };

  // --- NEW FUNCTION TO BE ADDED ---
  const resetPassword = async (token, password) => {
    try {
      const response = await api.post('/auth/reset-password', { token, password });
      return { success: true, message: response.data.message };
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Password reset failed');
    }
  };

  const getVerificationStatus = async () => {
    try {
      const status = await digilockerApi.getVerificationStatus();
      return status;
    } catch (error) {
      throw new Error(error.message);
    }
  };

  const value = {
    user,
    token,
    loading,
    login,
    register,
    verifyOTP,
    requestOTP,
    logout,
    verifyDigilocker,
    verifyFace,
    getVerificationStatus,
    setAuthData,
    resetPassword // <-- Make sure this is exported
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};