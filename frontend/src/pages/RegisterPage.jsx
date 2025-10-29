import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import OTPModal from '../components/OTPModal';
import DigilockerVerification from '../components/DigilockerVerification';
import FaceVerification from '../components/FaceVerification';

const RegisterPage = () => {
  const { register } = useAuth();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, feedback: '' });
  const [showOTPModal, setShowOTPModal] = useState(false);
  const [otpEmail, setOtpEmail] = useState('');
  const [showDigilockerModal, setShowDigilockerModal] = useState(false);
  const [showFaceModal, setShowFaceModal] = useState(false);
  const [verificationSuccess, setVerificationSuccess] = useState({
    digilocker: false,
    face: false
  });

  const calculatePasswordStrength = (password) => {
    let score = 0;
    let feedback = 'Very Weak';

    if (password.length >= 8) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[@$!%*?&]/.test(password)) score++;

    switch (score) {
      case 0:
      case 1:
        feedback = 'Very Weak';
        break;
      case 2:
        feedback = 'Weak';
        break;
      case 3:
        feedback = 'Fair';
        break;
      case 4:
        feedback = 'Good';
        break;
      case 5:
        feedback = 'Strong';
        break;
    }

    return { score, feedback };
  };

  const getPasswordRequirements = (password) => {
    return [
      { text: 'At least 8 characters', met: password.length >= 8 },
      { text: 'One lowercase letter', met: /[a-z]/.test(password) },
      { text: 'One uppercase letter', met: /[A-Z]/.test(password) },
      { text: 'One number', met: /\d/.test(password) },
      { text: 'One special character', met: /[@$!%*?&]/.test(password) }
    ];
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Calculate password strength for password field
    if (name === 'password') {
      setPasswordStrength(calculatePasswordStrength(value));
    }

    // Clear messages when user starts typing
    if (error) setError('');
    if (success) setSuccess('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    // Validate passwords match
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    // Validate password strength
    if (passwordStrength.score < 3) {
      setError('Password is too weak. Please choose a stronger password.');
      setLoading(false);
      return;
    }

    try {
      const result = await register({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        password: formData.password
      });

      if (result.requiresVerification) {
        setSuccess(result.message);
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
    setSuccess('Email verified successfully! You can now sign in.');
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: ''
    });
    setPasswordStrength({ score: 0, feedback: '' });
  };

  const handleOTPCancel = () => {
    setShowOTPModal(false);
    setOtpEmail('');
  };

  const handleDigilockerClick = () => {
    // Show instructions before opening modal
    setSuccess('To get your Digilocker token: 1) Visit digilocker.gov.in 2) Login to your account 3) Go to "Issued Documents" 4) Click "Share" on any document 5) Copy the generated token');
    setShowDigilockerModal(true);
  };

  const handleDigilockerSuccess = (result) => {
    setShowDigilockerModal(false);
    setVerificationSuccess(prev => ({ ...prev, digilocker: true }));
    setSuccess('Digilocker verification completed successfully!');
  };

  const handleDigilockerCancel = () => {
    setShowDigilockerModal(false);
  };

  const handleFaceClick = () => {
    setShowFaceModal(true);
  };

  const handleFaceSuccess = (result) => {
    setShowFaceModal(false);
    setVerificationSuccess(prev => ({ ...prev, face: true }));
    setSuccess('Face registration completed successfully!');
  };

  const handleFaceCancel = () => {
    setShowFaceModal(false);
  };

  const requirements = getPasswordRequirements(formData.password);

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <div className="voting-icon">
            🗳️
          </div>
          <h1>Create Account</h1>
          <p>Join our secure voting platform</p>
        </div>

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {success && (
          <div className="success-message">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div style={{ display: 'flex', gap: '16px' }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label htmlFor="firstName">First Name</label>
              <input
                type="text"
                id="firstName"
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
                className="form-input"
                placeholder="First name"
                required
                disabled={loading}
              />
            </div>

            <div className="form-group" style={{ flex: 1 }}>
              <label htmlFor="lastName">Last Name</label>
              <input
                type="text"
                id="lastName"
                name="lastName"
                value={formData.lastName}
                onChange={handleChange}
                className="form-input"
                placeholder="Last name"
                required
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className="form-input"
              placeholder="Enter your email"
              required
              disabled={loading}
            />
          </div>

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
                placeholder="Create a strong password"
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

            {formData.password && (
              <div className="password-strength">
                <div className="strength-bar">
                  <div 
                    className={`strength-fill ${passwordStrength.feedback.toLowerCase().replace(' ', '')}`}
                  ></div>
                </div>
                <div className="strength-text">
                  Password strength: {passwordStrength.feedback}
                </div>
                <div className="password-requirements">
                  {requirements.map((req, index) => (
                    <div key={index} className={`requirement ${req.met ? 'met' : ''}`}>
                      <span className="requirement-icon">
                        {req.met ? '✓' : '○'}
                      </span>
                      {req.text}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <div className="password-input-container">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                className={`form-input ${
                  formData.confirmPassword && formData.password !== formData.confirmPassword 
                    ? 'error' 
                    : ''
                }`}
                placeholder="Confirm your password"
                required
                disabled={loading}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                disabled={loading}
              >
                {showConfirmPassword ? '👁️' : '👁️‍🗨️'}
              </button>
            </div>
            {formData.confirmPassword && formData.password !== formData.confirmPassword && (
              <div style={{ color: '#e53e3e', fontSize: '12px', marginTop: '4px' }}>
                Passwords do not match
              </div>
            )}
          </div>

          <button
            type="submit"
            className="auth-button"
            disabled={loading || passwordStrength.score < 3}
          >
            {loading ? (
              <div className="button-loading">
                <div className="button-spinner"></div>
                Creating Account...
              </div>
            ) : (
              'Create Account'
            )}
          </button>
        </form>

        {/* Email Re-verification Button */}
        {success && success.includes('Email verified') && (
          <div style={{ 
            marginTop: '16px',
            textAlign: 'center'
          }}>
            <button
              type="button"
              onClick={() => {
                setSuccess('');
                setOtpEmail(formData.email);
                setShowOTPModal(true);
              }}
              style={{
                background: 'transparent',
                color: '#667eea',
                border: '1px solid #667eea',
                padding: '8px 16px',
                borderRadius: '6px',
                fontSize: '14px',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              Re-verify Email
            </button>
          </div>
        )}

        {/* Advanced Verification Options */}
        <div style={{ 
          marginTop: '24px', 
          padding: '20px', 
          background: '#f0f8ff', 
          borderRadius: '12px',
          border: '1px solid #bee3f8'
        }}>
          <h3 style={{ 
            color: '#2b6cb0', 
            marginBottom: '16px', 
            fontSize: '16px',
            textAlign: 'center'
          }}>
            🔒 Enhanced Verification Options
          </h3>
          <p style={{ 
            color: '#4a5568', 
            fontSize: '14px', 
            textAlign: 'center',
            marginBottom: '16px'
          }}>
            Strengthen your account security with advanced verification methods
          </p>
          
          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              type="button"
              onClick={handleDigilockerClick}
              disabled={loading || verificationSuccess.digilocker}
              style={{
                flex: 1,
                background: verificationSuccess.digilocker 
                  ? '#48bb78' 
                  : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                padding: '12px 16px',
                borderRadius: '8px',
                fontWeight: '600',
                cursor: loading || verificationSuccess.digilocker ? 'not-allowed' : 'pointer',
                fontSize: '14px',
                transition: 'all 0.2s ease'
              }}
            >
              {verificationSuccess.digilocker ? '✓ Digilocker Verified' : '🏛️ Verify with Digilocker'}
            </button>
            
            <button
              type="button"
              onClick={handleFaceClick}
              disabled={loading || verificationSuccess.face}
              style={{
                flex: 1,
                background: verificationSuccess.face 
                  ? '#48bb78' 
                  : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                padding: '12px 16px',
                borderRadius: '8px',
                fontWeight: '600',
                cursor: loading || verificationSuccess.face ? 'not-allowed' : 'pointer',
                fontSize: '14px',
                transition: 'all 0.2s ease'
              }}
            >
              {verificationSuccess.face ? '✓ Face Registered' : '👤 Register Face'}
            </button>
          </div>
        </div>
        <div className="auth-link">
          Already have an account? <Link to="/login">Sign In</Link>
        </div>

        <div style={{ marginTop: '20px', padding: '16px', background: '#f0f4ff', borderRadius: '8px', fontSize: '14px', color: '#4a5568' }}>
          <strong>🔒 Security Features:</strong>
          <ul style={{ marginTop: '8px', paddingLeft: '20px' }}>
            <li>Email verification required</li>
            <li>Two-factor authentication enabled</li>
            <li>Secure password encryption</li>
            <li>Account lockout protection</li>
          </ul>
        </div>
      </div>

      {showOTPModal && (
        <OTPModal
          email={otpEmail}
          type="registration"
          onSuccess={handleOTPSuccess}
          onCancel={handleOTPCancel}
        />
      )}

      {showDigilockerModal && (
        <DigilockerVerification
          onSuccess={handleDigilockerSuccess}
          onCancel={handleDigilockerCancel}
        />
      )}

      {showFaceModal && (
        <FaceVerification
          isRegistration={true}
          onSuccess={handleFaceSuccess}
          onCancel={handleFaceCancel}
        />
      )}
    </div>
  );
};

export default RegisterPage;