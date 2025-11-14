import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import OTPModal from '../components/OTPModal';
import FaceVerification from '../components/FaceVerification';
import digilockerApi from '../services/digilockerApi';

const LoginPage = () => {
  // --- 1. GET THE NEW setAuthData FUNCTION ---
  const { login, setAuthData } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showOTPModal, setShowOTPModal] = useState(false);
  const [otpEmail, setOtpEmail] = useState('');
  const [showFaceModal, setShowFaceModal] = useState(false);
  
  // --- 2. REMOVE THE showFaceEmailInput STATE ---
  // (We don't need it anymore, the password field will always be visible)

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const result = await login(formData.email, formData.password);
      
      if (result.requiresTwoFactor) {
        setOtpEmail(formData.email);
        setShowOTPModal(true);
      } else if (result.requiresVerification) {
        setOtpEmail(formData.email);
        setShowOTPModal(true);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOTPSuccess = () => {
    setShowOTPModal(false);
    setOtpEmail('');
  };

  const handleOTPCancel = () => {
    setShowOTPModal(false);
    setOtpEmail('');
  };

  const handleFaceLoginClick = () => {
    if (!formData.email) {
      setError('Please enter your email address first to use face login.');
      return;
    }
    setError('');
    setShowFaceModal(true);
  };

  // --- 3. THIS IS THE BIG FIX ---
  const handleFaceSuccess = (result) => {
    setShowFaceModal(false);
    console.log('Face login successful:', result);
    
    // Get the user data and tokens from the successful API call
    const { user, token, refreshToken } = result.data;
    
    // Use our new function to manually log the user in
    setAuthData(user, token, refreshToken);
  };
  // --- END OF FIX ---

  const handleFaceCancel = () => {
    setShowFaceModal(false);
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <div className="voting-icon">
            🗳️
          </div>
          <h1>Welcome Back</h1>
          <p>Sign in to your secure voting account</p>
        </div>

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange} // <-- 4. Use the simple handler
              className="form-input"
              placeholder="Enter your email"
              required
              disabled={loading}
            />
          </div>

          {/* --- 5. PASSWORD FIELD IS NOW ALWAYS VISIBLE --- */}
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className="password-input-container">
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="form-input"
                placeholder="Enter your password"
                required
                disabled={loading}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                disabled={loading}
              >
                {showPassword ? '👁️' : '👁️‍🗨️'}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="auth-button"
            disabled={loading}
          >
            {loading ? (
              <div className="button-loading">
                <div className="button-spinner"></div>
                Signing In...
              </div>
            ) : (
              'Sign In with Password' // <-- 6. Text is clearer
            )}
          </button>
        </form>

        {/* Face Login Option */}
        <div style={{ 
          marginTop: '24px', 
          textAlign: 'center'
        }}>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            margin: '20px 0',
            color: '#718096'
          }}>
            <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }}></div>
            <span style={{ padding: '0 16px', fontSize: '14px' }}>OR</span>
            <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }}></div>
          </div>
          
          <button
            type="button"
            onClick={handleFaceLoginClick}
            disabled={loading}
            style={{
              background: 'linear-gradient(135deg, #48bb78 0%, #38a169 100%)',
              color: 'white',
              border: 'none',
              padding: '12px 24px',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s ease',
              fontSize: '16px'
            }}
            onMouseOver={(e) => {
              if (!loading) {
                e.target.style.transform = 'translateY(-1px)';
                e.target.style.boxShadow = '0 8px 20px rgba(72, 187, 120, 0.3)';
              }
            }}
            onMouseOut={(e) => {
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = 'none';
            }}
          >
            👤 Sign In with Face Recognition
          </button>
        </div>
        <div className="auth-link" style={{ marginTop: '16px', textAlign: 'right' }}>
      <Link to="/forgot-password">Forgot Password?</Link>
    </div>
        <div className="auth-link">
          Don't have an account? <Link to="/register">Create Account</Link>
        </div>
      </div>

      {showOTPModal && (
        <OTPModal
          email={otpEmail}
          type="login"
          onSuccess={handleOTPSuccess}
          onCancel={handleOTPCancel}
        />
      )}

      {showFaceModal && (
        <FaceVerification
          isRegistration={false}
          onSuccess={handleFaceSuccess}
          onCancel={handleFaceCancel}
          // Pass the correct API function
          apiService={(descriptor) => digilockerApi.loginWithFace(formData.email, descriptor)}
        />
      )}
    </div>
  );
};

export default LoginPage;