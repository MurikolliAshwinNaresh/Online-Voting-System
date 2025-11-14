import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import OTPModal from '../components/OTPModal';

const ForgotPasswordPage = () => {
  const { requestOTP, verifyOTP } = useAuth();
  const navigate = useNavigate();
  
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showOTPModal, setShowOTPModal] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await requestOTP(email, 'password_reset');
      setShowOTPModal(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOTPSuccess = (result) => {
    // verifyOTP for 'password_reset' returns a resetToken
    const { resetToken } = result.data;
    setShowOTPModal(false);
    
    // Navigate to the reset password page with the token
    navigate(`/reset-password/${resetToken}`);
  };

  const handleOTPCancel = () => {
    setShowOTPModal(false);
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <div className="voting-icon">
            🗳️
          </div>
          <h1>Forgot Password</h1>
          <p>Enter your email to receive a reset code</p>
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
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="form-input"
              placeholder="Enter your email"
              required
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            className="auth-button"
            disabled={loading}
          >
            {loading ? (
              <div className="button-loading">
                <div className="button-spinner"></div>
                Sending Code...
              </div>
            ) : (
              'Send Reset Code'
            )}
          </button>
        </form>

        <div className="auth-link">
          Remember your password? <Link to="/login">Sign In</Link>
        </div>
      </div>

      {showOTPModal && (
        <OTPModal
          email={email}
          type="password_reset"
          onSuccess={handleOTPSuccess}
          onCancel={handleOTPCancel}
        />
      )}
    </div>
  );
};

export default ForgotPasswordPage;