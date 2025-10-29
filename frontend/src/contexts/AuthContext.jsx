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
          // Set the token in the API service
          api.defaults.headers.common['Authorization'] = `Bearer ${savedToken}`;
          
          // Verify token by fetching user profile
          const response = await api.get('/auth/profile');
          setUser(response.data.data.user);
          setToken(savedToken);
        } catch (error) {
          console.error('Token verification failed:', error);
          // Clear invalid token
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

  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      
      if (response.data.requiresTwoFactor) {
        // Return indication that 2FA is required
        return {
          success: true,
          requiresTwoFactor: true,
          email: response.data.email,
          message: response.data.message
        };
      }
      
      if (response.data.requiresVerification) {
        // Return indication that email verification is required
        return {
          success: true,
          requiresVerification: true,
          email: email,
          message: response.data.message
        };
      }
      
      // Direct login without 2FA (shouldn't happen with current backend)
      const { token: newToken, user: userData } = response.data.data;
      
      localStorage.setItem('token', newToken);
      api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
      
      setToken(newToken);
      setUser(userData);
      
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
        // Login OTP verification - set user and token
        const { token: newToken, user: userData } = response.data.data;
        
        localStorage.setItem('token', newToken);
        api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
        
        setToken(newToken);
        setUser(userData);
        
        return { success: true, user: userData, message: response.data.message };
      }
      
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
      // Clear local state regardless of API call success
      localStorage.removeItem('token');
      delete api.defaults.headers.common['Authorization'];
      setToken(null);
      setUser(null);
    }
  };

  const verifyDigilocker = async (digilockerData) => {
    try {
      const response = await digilockerApi.verifyDigilocker(digilockerData);
      
      // Update user state with verification status
      if (user) {
        setUser(prev => ({
          ...prev,
          digilockerVerified: true,
          isVerified: true // Mark user as verified when Digilocker is verified
        }));
      }
      
      return { success: true, message: response.message, data: response.data };
    } catch (error) {
      throw new Error(error.message);
    }
  };

  const verifyFace = async (faceImage, isRegistration = false) => {
    try {
      const response = await digilockerApi.verifyFace(faceImage, isRegistration);
      
      // Update user state with verification status
      if (user && response.data?.verified) {
        setUser(prev => ({
          ...prev,
          faceVerified: true,
          isVerified: true // Mark user as verified when face is verified
        }));
      }
      
      return { success: true, message: response.message, data: response.data };
    } catch (error) {
      throw new Error(error.message);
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
    getVerificationStatus
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};