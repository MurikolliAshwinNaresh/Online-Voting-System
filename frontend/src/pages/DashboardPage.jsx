import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import DigilockerVerification from '../components/DigilockerVerification';
import FaceVerification from '../components/FaceVerification';
import digilockerApi from '../services/digilockerApi';

const DashboardPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // --- Re-added logic for verification modals ---
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showDigilockerModal, setShowDigilockerModal] = useState(false);
  const [showFaceModal, setShowFaceModal] = useState(false);
  
  // Get verification status from the user object
  const verificationSuccess = {
    digilocker: user?.digilockerVerified || false,
    face: user?.faceVerified || false
  };

  const handleDigilockerSuccess = (result) => {
    setShowDigilockerModal(false);
    setSuccess('Digilocker verification completed successfully!');
    // AuthContext will automatically update the user object
  };

  const handleDigilockerCancel = () => {
    setShowDigilockerModal(false);
  };

  const handleFaceSuccess = (result) => {
    setShowFaceModal(false);
    setSuccess('Face registration completed successfully!');
    // AuthContext will automatically update the user object
  };

  const handleFaceCancel = () => {
    setShowFaceModal(false);
  };
  // --- End of re-added logic ---

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleString();
  };

  // --- THIS IS THE UPDATED FUNCTION ---
  const handleVoteClick = () => {
    navigate('/elections'); // Changed from '/vote' to '/elections'
  };

  return (
    <>
      <div className="dashboard-container">
        <div className="dashboard-header">
          <h1 className="dashboard-title">Voting Platform Dashboard</h1>
          <div style={{ display: 'flex', gap: '12px' }}>
            {user?.role === 'admin' && (
              <button
                onClick={() => navigate('/admin')}
                style={{
                  background: 'linear-gradient(135deg, #e53e3e 0%, #c53030 100%)',
                  color: 'white',
                  border: 'none',
                  padding: '10px 20px',
                  borderRadius: '8px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
              >
                🔧 Admin Dashboard
              </button>
            )}
            <button
              onClick={handleVoteClick}
              style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                padding: '10px 20px',
                borderRadius: '8px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              🗳️ Cast Vote
            </button>
            <button onClick={handleLogout} className="logout-button">
              Sign Out
            </button>
          </div>
        </div>

        <div className="dashboard-content">
          <h2 style={{ color: '#1a202c', marginBottom: '24px', fontSize: '20px' }}>
            Welcome back, {user?.firstName}! 👋
          </h2>

          {/* Show error/success messages */}
          {error && <div className="error-message" style={{ marginBottom: '16px' }}>{error}</div>}
          {success && <div className="success-message" style={{ marginBottom: '16px' }}>{success}</div>}
          
          {/* --- START: VERIFICATION SECTION (RE-ADDED) --- */}
          {!verificationSuccess.digilocker || !verificationSuccess.face ? (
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
                🔒 Complete Your Verification
              </h3>
              <p style={{
                color: '#4a5568',
                fontSize: '14px',
                textAlign: 'center',
                marginBottom: '16px'
              }}>
                To be eligible to vote, you must complete all verification steps.
              </p>
              
              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  type="button"
                  onClick={() => setShowDigilockerModal(true)}
                  disabled={verificationSuccess.digilocker}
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
                    cursor: verificationSuccess.digilocker ? 'not-allowed' : 'pointer',
                    fontSize: '14px',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {verificationSuccess.digilocker ? '✓ Digilocker Verified' : '🏛️ Verify with Digilocker'}
                </button>
                
                <button
                  type="button"
                  onClick={() => setShowFaceModal(true)}
                  disabled={verificationSuccess.face}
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
                    cursor: verificationSuccess.face ? 'not-allowed' : 'pointer',
                    fontSize: '14px',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {verificationSuccess.face ? '✓ Face Registered' : '👤 Register Face'}
                </button>
              </div>
            </div>
          ) : (
            <div className="success-message" style={{ textAlign: 'center', marginBottom: '24px' }}>
              <strong>Congratulations!</strong> You are fully verified and eligible to vote.
            </div>
          )}
          {/* --- END: VERIFICATION SECTION --- */}


          <div className="user-info" style={{ marginTop: '32px' }}>
            <div className="info-card">
              <h3>Personal Information</h3>
              <p>{user?.firstName} {user?.lastName}</p>
            </div>

            <div className="info-card">
              <h3>Email Address</h3>
              <p>{user?.email}</p>
            </div>

            <div className="info-card">
              <h3>Account Status</h3>
              <div className="security-status">
                <span className={`status-indicator ${user?.isVerified ? 'verified' : 'unverified'}`}></span>
                <p>{user?.isVerified ? 'Verified' : 'Unverified'}</p>
              </div>
            </div>
            
            {/* --- START: Show Verification Status (RE-ADDED) --- */}
            <div className="info-card">
              <h3>Digilocker Status</h3>
              <div className="security-status">
                <span className={`status-indicator ${user?.digilockerVerified ? 'verified' : 'unverified'}`}></span>
                <p>{user?.digilockerVerified ? 'Verified' : 'Not Verified'}</p>
              </div>
            </div>
            
            <div className="info-card">
              <h3>Face Status</h3>
              <div className="security-status">
                <span className={`status-indicator ${user?.faceVerified ? 'verified' : 'unverified'}`}></span>
                <p>{user?.faceVerified ? 'Registered' : 'Not Registered'}</p>
              </div>
            </div>
            {/* --- END: Show Verification Status --- */}

            <div className="info-card">
              <h3>Account Role</h3>
              <p style={{ textTransform: 'capitalize' }}>{user?.role || 'Voter'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* --- START: Modals (RE-ADDED) --- */}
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
          apiService={(faceImage, descriptor) => digilockerApi.registerFace(faceImage, descriptor)}
        />
      )}
      {/* --- END: Modals --- */}
    </>
  );
};

export default DashboardPage;