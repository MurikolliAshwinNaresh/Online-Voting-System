import React, { useState } from 'react';
import digilockerApi from '../services/digilockerApi';

const DigilockerVerification = ({ onSuccess, onCancel }) => {
  const [formData, setFormData] = useState({
    digilockerToken: '',
    aadhaarNumber: '',
    fullName: '',
    dateOfBirth: '',
    gender: '',
    address: {
      street: '',
      city: '',
      state: '',
      pincode: ''
    },
    profilePhoto: '',
    documentType: 'aadhaar',
    documentNumber: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState(1); // 1: Token, 2: Details, 3: Verification

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    if (name.startsWith('address.')) {
      const addressField = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        address: {
          ...prev.address,
          [addressField]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
    
    if (error) setError('');
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setFormData(prev => ({
          ...prev,
          profilePhoto: event.target.result
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTokenSubmit = async (e) => {
    e.preventDefault();
    if (!formData.digilockerToken || !formData.aadhaarNumber) {
      setError('Please provide both Digilocker token and Aadhaar number');
      return;
    }
    setStep(2);
  };

  const handleDetailsSubmit = async (e) => {
    e.preventDefault();
    
    // Validate required fields
    const requiredFields = ['fullName', 'dateOfBirth', 'gender', 'profilePhoto', 'documentNumber'];
    const missingFields = requiredFields.filter(field => !formData[field]);
    
    if (missingFields.length > 0) {
      setError(`Please fill in all required fields: ${missingFields.join(', ')}`);
      return;
    }
    
    setStep(3);
  };

  const handleVerification = async () => {
    setLoading(true);
    setError('');

    try {
      const result = await digilockerApi.verifyDigilocker(formData);
      onSuccess(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto' }}>
        <div className="modal-header">
          <h2>🏛️ Digilocker Verification</h2>
          <p>Verify your identity using Digilocker credentials</p>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            marginTop: '16px',
            gap: '8px'
          }}>
            {[1, 2, 3].map(stepNum => (
              <div
                key={stepNum}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: step >= stepNum ? '#667eea' : '#e2e8f0',
                  color: step >= stepNum ? 'white' : '#a0aec0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: '600',
                  fontSize: '14px'
                }}
              >
                {stepNum}
              </div>
            ))}
          </div>
        </div>

        {error && (
          <div className="error-message" style={{ marginBottom: '20px' }}>
            {error}
          </div>
        )}

        {/* Step 1: Token and Aadhaar */}
        {step === 1 && (
          <div>
            {/* Help Text */}
            <div style={{ 
              background: '#f0f8ff', 
              border: '1px solid #bee3f8',
              borderRadius: '8px',
              padding: '16px',
              marginBottom: '20px'
            }}>
              <h4 style={{ color: '#2b6cb0', marginBottom: '8px', fontSize: '14px' }}>
                📋 How to get your Digilocker Token:
              </h4>
              <ol style={{ color: '#4a5568', fontSize: '13px', lineHeight: '1.5', paddingLeft: '16px' }}>
                <li>Visit <strong>digilocker.gov.in</strong> and login to your account</li>
                <li>Go to <strong>"Issued Documents"</strong> section</li>
                <li>Select any document (Aadhaar, PAN, etc.)</li>
                <li>Click <strong>"Share"</strong> button</li>
                <li>Copy the generated <strong>access token</strong></li>
                <li>Paste the token in the field below</li>
              </ol>
            </div>

            <form onSubmit={handleTokenSubmit}>
              <div className="form-group">
                <label htmlFor="digilockerToken">Digilocker Token</label>
                <input
                  type="text"
                  id="digilockerToken"
                  name="digilockerToken"
                  value={formData.digilockerToken}
                  onChange={handleChange}
                  className="form-input"
                  placeholder="Enter your Digilocker token"
                  required
                  disabled={loading}
                />
              </div>

              <div className="form-group">
                <label htmlFor="aadhaarNumber">Aadhaar Number</label>
                <input
                  type="text"
                  id="aadhaarNumber"
                  name="aadhaarNumber"
                  value={formData.aadhaarNumber}
                  onChange={handleChange}
                  className="form-input"
                  placeholder="Enter 12-digit Aadhaar number"
                  maxLength="12"
                  required
                  disabled={loading}
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="modal-button secondary" onClick={onCancel}>
                  Cancel
                </button>
                <button type="submit" className="modal-button primary">
                  Next
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Step 2: Personal Details */}
        {step === 2 && (
          <form onSubmit={handleDetailsSubmit}>
            <div className="form-group">
              <label htmlFor="fullName">Full Name</label>
              <input
                type="text"
                id="fullName"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                className="form-input"
                placeholder="Enter your full name"
                required
                disabled={loading}
              />
            </div>

            <div style={{ display: 'flex', gap: '16px' }}>
              <div className="form-group" style={{ flex: 1 }}>
                <label htmlFor="dateOfBirth">Date of Birth</label>
                <input
                  type="date"
                  id="dateOfBirth"
                  name="dateOfBirth"
                  value={formData.dateOfBirth}
                  onChange={handleChange}
                  className="form-input"
                  required
                  disabled={loading}
                />
              </div>

              <div className="form-group" style={{ flex: 1 }}>
                <label htmlFor="gender">Gender</label>
                <select
                  id="gender"
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className="form-input"
                  required
                  disabled={loading}
                >
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="documentType">Document Type</label>
              <select
                id="documentType"
                name="documentType"
                value={formData.documentType}
                onChange={handleChange}
                className="form-input"
                required
                disabled={loading}
              >
                <option value="aadhaar">Aadhaar Card</option>
                <option value="pan">PAN Card</option>
                <option value="driving_license">Driving License</option>
                <option value="passport">Passport</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="documentNumber">Document Number</label>
              <input
                type="text"
                id="documentNumber"
                name="documentNumber"
                value={formData.documentNumber}
                onChange={handleChange}
                className="form-input"
                placeholder="Enter document number"
                required
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label htmlFor="profilePhoto">Profile Photo</label>
              <input
                type="file"
                id="profilePhoto"
                accept="image/*"
                onChange={handleFileUpload}
                className="form-input"
                required
                disabled={loading}
              />
              {formData.profilePhoto && (
                <div style={{ marginTop: '8px' }}>
                  <img
                    src={formData.profilePhoto}
                    alt="Profile"
                    style={{
                      width: '100px',
                      height: '100px',
                      objectFit: 'cover',
                      borderRadius: '8px',
                      border: '2px solid #e2e8f0'
                    }}
                  />
                </div>
              )}
            </div>

            <div className="modal-actions">
              <button type="button" className="modal-button secondary" onClick={() => setStep(1)}>
                Back
              </button>
              <button type="submit" className="modal-button primary">
                Next
              </button>
            </div>
          </form>
        )}

        {/* Step 3: Verification */}
        {step === 3 && (
          <div>
            <div style={{ 
              background: '#f0f8ff', 
              padding: '20px', 
              borderRadius: '12px',
              marginBottom: '24px',
              textAlign: 'center'
            }}>
              <h3 style={{ color: '#2b6cb0', marginBottom: '12px' }}>Ready to Verify</h3>
              <p style={{ color: '#4a5568', marginBottom: '16px' }}>
                Please review your information and click verify to complete the process.
              </p>
              <div style={{ 
                background: 'white', 
                padding: '16px', 
                borderRadius: '8px',
                textAlign: 'left'
              }}>
                <p><strong>Name:</strong> {formData.fullName}</p>
                <p><strong>Aadhaar:</strong> {formData.aadhaarNumber}</p>
                <p><strong>Document:</strong> {formData.documentType.toUpperCase()}</p>
                <p><strong>DOB:</strong> {formData.dateOfBirth}</p>
              </div>
            </div>

            <div className="modal-actions">
              <button type="button" className="modal-button secondary" onClick={() => setStep(2)}>
                Back
              </button>
              <button
                type="button"
                className="modal-button primary"
                onClick={handleVerification}
                disabled={loading}
              >
                {loading ? (
                  <div className="button-loading">
                    <div className="button-spinner"></div>
                    Verifying...
                  </div>
                ) : (
                  'Verify with Digilocker'
                )}
              </button>
            </div>
          </div>
        )}

        <div style={{ 
          marginTop: '20px', 
          padding: '12px', 
          background: '#f7fafc', 
          borderRadius: '8px', 
          fontSize: '12px', 
          color: '#718096',
          textAlign: 'center'
        }}>
          <strong>🔒 Secure:</strong> Your Digilocker data is encrypted and stored securely. 
          We only use this information for identity verification purposes.
        </div>
      </div>
    </div>
  );
};

export default DigilockerVerification;