import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';

const OTPModal = ({ email, type, onSuccess, onCancel }) => {
  const { verifyOTP, requestOTP } = useAuth();
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [countdown, setCountdown] = useState(300); // 5 minutes
  const [canResend, setCanResend] = useState(false);
  const inputRefs = useRef([]);

  useEffect(() => {
    // Focus first input on mount
    if (inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }

    // Start countdown timer
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleInputChange = (index, value) => {
    // Only allow digits
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Clear error when user starts typing
    if (error) setError('');

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all fields are filled
    if (newOtp.every(digit => digit !== '') && !loading) {
      handleSubmit(newOtp.join(''));
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      // Move to previous input on backspace if current is empty
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    
    if (pastedData.length === 6) {
      const newOtp = pastedData.split('');
      setOtp(newOtp);
      
      // Focus last input
      inputRefs.current[5]?.focus();
      
      // Auto-submit
      if (!loading) {
        handleSubmit(pastedData);
      }
    }
  };

  const handleSubmit = async (otpCode = otp.join('')) => {
    if (otpCode.length !== 6) {
      setError('Please enter all 6 digits');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await verifyOTP(email, otpCode, type);
      if (result.success) {
        onSuccess(result);
      }
    } catch (err) {
      setError(err.message);
      // Clear OTP on error
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!canResend) return;

    setLoading(true);
    setError('');

    try {
      await requestOTP(email, type);
      setCountdown(300); // Reset to 5 minutes
      setCanResend(false);
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getModalTitle = () => {
    switch (type) {
      case 'registration':
        return 'Verify Your Email';
      case 'login':
        return 'Two-Factor Authentication';
      case 'password_reset':
        return 'Reset Password';
      default:
        return 'Enter Verification Code';
    }
  };

  const getModalDescription = () => {
    switch (type) {
      case 'registration':
        return `We've sent a 6-digit verification code to ${email}. Please enter it below to complete your registration.`;
      case 'login':
        return `For your security, we've sent a 6-digit code to ${email}. Please enter it below to complete your login.`;
      case 'password_reset':
        return `We've sent a 6-digit code to ${email}. Please enter it below to reset your password.`;
      default:
        return `Please enter the 6-digit code sent to ${email}.`;
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>{getModalTitle()}</h2>
          <p>{getModalDescription()}</p>
        </div>

        {error && (
          <div className="error-message" style={{ marginBottom: '20px' }}>
            {error}
          </div>
        )}

        <div className="otp-input-container" onPaste={handlePaste}>
          {otp.map((digit, index) => (
            <input
              key={index}
              ref={el => inputRefs.current[index] = el}
              type="tel"
              inputMode="numeric"
              maxLength="1"
              value={digit}
              onChange={(e) => handleInputChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              className={`otp-input ${digit ? 'filled' : ''}`}
              disabled={loading}
              autoComplete="one-time-code"
            />
          ))}
        </div>

        <div className={`countdown-timer ${countdown < 60 ? 'warning' : ''}`}>
          {countdown > 0 ? (
            `Code expires in ${formatTime(countdown)}`
          ) : (
            'Code has expired'
          )}
        </div>

        <div className="resend-container">
          <button
            type="button"
            className="resend-button"
            onClick={handleResend}
            disabled={!canResend || loading}
          >
            {canResend ? 'Resend Code' : `Resend in ${formatTime(countdown)}`}
          </button>
        </div>

        <div className="modal-actions">
          <button
            type="button"
            className="modal-button secondary"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="modal-button primary"
            onClick={() => handleSubmit()}
            disabled={loading || otp.some(digit => !digit)}
          >
            {loading ? (
              <div className="button-loading">
                <div className="button-spinner"></div>
                Verifying...
              </div>
            ) : (
              'Verify Code'
            )}
          </button>
        </div>

        <div style={{ 
          marginTop: '20px', 
          padding: '12px', 
          background: '#f7fafc', 
          borderRadius: '8px', 
          fontSize: '12px', 
          color: '#718096',
          textAlign: 'center'
        }}>
          <strong>Security Tip:</strong> Never share your verification code with anyone. 
          Our team will never ask for your code.
        </div>
      </div>
    </div>
  );
};

export default OTPModal;