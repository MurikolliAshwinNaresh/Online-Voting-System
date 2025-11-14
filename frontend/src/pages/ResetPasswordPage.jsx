import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const ResetPasswordPage = () => {
  const { token } = useParams();
  const { resetPassword } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // --- 1. ADDED PASSWORD STRENGTH STATE ---
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, feedback: '' });

  // --- 2. ADDED HELPER FUNCTIONS (COPIED FROM REGISTER PAGE) ---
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
  // --- END OF ADDED FUNCTIONS ---

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // --- 3. ADDED STRENGTH CALCULATION ---
    if (name === 'password') {
      setPasswordStrength(calculatePasswordStrength(value));
    }
    // --- END OF ADDITION ---

    if (error) setError('');
    if (success) setSuccess('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }
    
    // --- 4. ADDED STRENGTH CHECK ---
    if (passwordStrength.score < 3) {
      setError('Password is too weak. Please choose a stronger password.');
      setLoading(false);
      return;
    }
    // --- END OF ADDITION ---

    try {
      const result = await resetPassword(token, formData.password);
      setSuccess(result.message + " Redirecting to login...");
      
      setTimeout(() => {
        navigate('/login');
      }, 2000);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // --- 5. GET REQUIREMENTS FOR RENDERING ---
  const requirements = getPasswordRequirements(formData.password);

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <div className="voting-icon">
            🗳️
          </div>
          <h1>Set New Password</h1>
          <p>Please enter your new strong password</p>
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
          <div className="form-group">
            <label htmlFor="password">New Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className="form-input"
              placeholder="Enter new password"
              required
              disabled={loading || success}
            />
            {/* --- 6. ADDED STRENGTH UI --- */}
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
            {/* --- END OF STRENGTH UI --- */}
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm New Password</label>
            <input
              type="password"
              id="confirmPassword"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              className="form-input"
              placeholder="Confirm new password"
              required
              disabled={loading || success}
            />
          </div>

          <button
            type="submit"
            className="auth-button"
            // --- 7. UPDATED DISABLED CHECK ---
            disabled={loading || success || passwordStrength.score < 3}
          >
            {loading ? (
              <div className="button-loading">
                <div className="button-spinner"></div>
                Resetting...
              </div>
            ) : (
              'Reset Password'
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ResetPasswordPage;