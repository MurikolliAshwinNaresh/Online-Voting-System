import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const DashboardPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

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

  const handleVoteClick = () => {
    navigate('/vote');
  };

  return (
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
              onMouseOver={(e) => {
                e.target.style.transform = 'translateY(-1px)';
                e.target.style.boxShadow = '0 4px 12px rgba(229, 62, 62, 0.3)';
              }}
              onMouseOut={(e) => {
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = 'none';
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
            onMouseOver={(e) => {
              e.target.style.transform = 'translateY(-1px)';
              e.target.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.3)';
            }}
            onMouseOut={(e) => {
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = 'none';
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

        <div className="user-info">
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

          <div className="info-card">
            <h3>Two-Factor Authentication</h3>
            <div className="security-status">
              <span className={`status-indicator ${user?.twoFactorEnabled ? 'verified' : 'unverified'}`}></span>
              <p>{user?.twoFactorEnabled ? 'Enabled' : 'Disabled'}</p>
            </div>
          </div>

          <div className="info-card">
            <h3>Account Role</h3>
            <p style={{ textTransform: 'capitalize' }}>{user?.role || 'Voter'}</p>
          </div>

          <div className="info-card">
            <h3>Last Login</h3>
            <p>{formatDate(user?.lastLogin)}</p>
          </div>

          <div className="info-card">
            <h3>Member Since</h3>
            <p>{formatDate(user?.createdAt)}</p>
          </div>

          <div className="info-card">
            <h3>Account ID</h3>
            <p style={{ fontFamily: 'monospace', fontSize: '14px', wordBreak: 'break-all' }}>
              {user?.id}
            </p>
          </div>
        </div>

        <div style={{ 
          background: '#f0f8ff', 
          border: '1px solid #bee3f8', 
          borderRadius: '12px', 
          padding: '20px', 
          marginTop: '24px' 
        }}>
          <h3 style={{ color: '#2b6cb0', marginBottom: '12px', fontSize: '16px' }}>
            🗳️ Voting Platform Features
          </h3>
          <div style={{ color: '#2d3748', fontSize: '14px', lineHeight: '1.6' }}>
            <p style={{ marginBottom: '8px' }}>
              <strong>Secure Authentication:</strong> Your account is protected with enterprise-grade security including two-factor authentication and encrypted password storage.
            </p>
            <p style={{ marginBottom: '8px' }}>
              <strong>Secure Voting:</strong> Cast your vote securely with one-vote-per-user validation and encrypted vote storage.
            </p>
            <p>
              <strong>Privacy Protection:</strong> Your voting choices are encrypted and anonymous while maintaining audit capabilities.
            </p>
            <div style={{ 
              marginTop: '16px', 
              padding: '12px', 
              background: 'rgba(102, 126, 234, 0.1)', 
              borderRadius: '8px',
              textAlign: 'center'
            }}>
              <button 
                onClick={handleVoteClick}
                style={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  border: 'none',
                  padding: '12px 24px',
                  borderRadius: '8px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  fontSize: '16px',
                  transition: 'all 0.2s ease'
                }}
                onMouseOver={(e) => {
                  e.target.style.transform = 'translateY(-2px)';
                  e.target.style.boxShadow = '0 8px 20px rgba(102, 126, 234, 0.4)';
                }}
                onMouseOut={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = 'none';
                }}
              >
                🗳️ Go to Voting Page
              </button>
            </div>
          </div>
        </div>

        <div style={{ 
          background: '#fff5f5', 
          border: '1px solid #fed7d7', 
          borderRadius: '12px', 
          padding: '20px', 
          marginTop: '16px' 
        }}>
          <h3 style={{ color: '#c53030', marginBottom: '12px', fontSize: '16px' }}>
            🔒 Security Notice
          </h3>
          <div style={{ color: '#2d3748', fontSize: '14px', lineHeight: '1.6' }}>
            <p>
              For your security, always sign out when using shared computers. 
              If you notice any suspicious activity on your account, please contact support immediately.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;