import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import electionApi from '../services/electionApi';

const ElectionListPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [elections, setElections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchElections();
  }, []);

  const fetchElections = async () => {
    try {
      setLoading(true);
      const response = await electionApi.getActiveElections();
      setElections(response.data.elections);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleElectionSelect = (electionId) => {
    navigate(`/vote/${electionId}`);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getElectionStatus = (election) => {
    const now = new Date();
    const start = new Date(election.startDate);
    const end = new Date(election.endDate);

    if (now < start) return { status: 'upcoming', color: '#f59e0b', text: 'Upcoming' };
    if (now > end) return { status: 'completed', color: '#6b7280', text: 'Completed' };
    return { status: 'active', color: '#10b981', text: 'Active' };
  };

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading elections...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1 className="dashboard-title">🗳️ Select an Election</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button 
            onClick={() => navigate('/dashboard')}
            style={{
              background: '#6b7280',
              color: 'white',
              border: 'none',
              padding: '10px 20px',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            ← Back to Dashboard
          </button>
          <span style={{ color: '#1a202c', fontWeight: '500' }}>
            Welcome, {user?.firstName}
          </span>
        </div>
      </div>

      <div className="dashboard-content">
        {error && (
          <div className="error-message" style={{ marginBottom: '24px' }}>
            {error}
          </div>
        )}

        {elections.length === 0 ? (
          <div style={{ 
            textAlign: 'center', 
            padding: '48px',
            color: '#718096'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>🗳️</div>
            <h3 style={{ marginBottom: '8px' }}>No Active Elections</h3>
            <p>There are currently no elections available for voting.</p>
          </div>
        ) : (
          <div>
            <div style={{ marginBottom: '32px', textAlign: 'center' }}>
              <h2 style={{ color: '#1a202c', marginBottom: '8px' }}>Available Elections</h2>
              <p style={{ color: '#718096' }}>
                Choose an election to participate in. You can vote once per election.
              </p>
            </div>

            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', 
              gap: '24px' 
            }}>
              {elections.map((election) => {
                const statusInfo = getElectionStatus(election);
                
                return (
                  <div
                    key={election._id}
                    style={{
                      background: 'white',
                      border: '2px solid #e2e8f0',
                      borderRadius: '16px',
                      padding: '24px',
                      transition: 'all 0.2s ease',
                      cursor: statusInfo.status === 'active' ? 'pointer' : 'default',
                      opacity: statusInfo.status === 'active' ? 1 : 0.7
                    }}
                    className="election-card"
                    onClick={() => statusInfo.status === 'active' && handleElectionSelect(election._id)}
                  >
                    <div style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'flex-start',
                      marginBottom: '16px'
                    }}>
                      <h3 style={{ 
                        color: '#1a202c', 
                        fontSize: '20px', 
                        fontWeight: '700',
                        margin: 0,
                        flex: 1
                      }}>
                        {election.title}
                      </h3>
                      <div style={{
                        background: statusInfo.color,
                        color: 'white',
                        padding: '4px 12px',
                        borderRadius: '12px',
                        fontSize: '12px',
                        fontWeight: '600',
                        marginLeft: '12px'
                      }}>
                        {statusInfo.text}
                      </div>
                    </div>

                    <p style={{ 
                      color: '#4a5568', 
                      fontSize: '14px', 
                      lineHeight: '1.5',
                      marginBottom: '16px'
                    }}>
                      {election.description}
                    </p>

                    <div style={{ 
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '12px',
                      marginBottom: '20px'
                    }}>
                      <div style={{ 
                        background: '#f7fafc', 
                        padding: '12px', 
                        borderRadius: '8px'
                      }}>
                        <div style={{ fontSize: '12px', color: '#718096', marginBottom: '4px' }}>
                          Starts
                        </div>
                        <div style={{ fontSize: '14px', color: '#2d3748', fontWeight: '600' }}>
                          {formatDate(election.startDate)}
                        </div>
                      </div>
                      <div style={{ 
                        background: '#f7fafc', 
                        padding: '12px', 
                        borderRadius: '8px'
                      }}>
                        <div style={{ fontSize: '12px', color: '#718096', marginBottom: '4px' }}>
                          Ends
                        </div>
                        <div style={{ fontSize: '14px', color: '#2d3748', fontWeight: '600' }}>
                          {formatDate(election.endDate)}
                        </div>
                      </div>
                    </div>

                    <div style={{ 
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '16px'
                    }}>
                      <div style={{ fontSize: '14px', color: '#718096' }}>
                        Candidates: <strong>{election.candidateCount || 0}</strong>
                      </div>
                      <div style={{ fontSize: '14px', color: '#718096' }}>
                        Votes: <strong>{election.voteCount || 0}</strong>
                      </div>
                    </div>

                    {statusInfo.status === 'active' && (
                      <button
                        style={{
                          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                          color: 'white',
                          border: 'none',
                          padding: '12px 24px',
                          borderRadius: '8px',
                          fontWeight: '600',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          width: '100%'
                        }}
                        onMouseOver={(e) => {
                          e.target.style.transform = 'translateY(-2px)';
                          e.target.style.boxShadow = '0 8px 20px rgba(102, 126, 234, 0.3)';
                        }}
                        onMouseOut={(e) => {
                          e.target.style.transform = 'translateY(0)';
                          e.target.style.boxShadow = 'none';
                        }}
                      >
                        Vote in this Election →
                      </button>
                    )}

                    {statusInfo.status === 'upcoming' && (
                      <div style={{
                        background: '#fef3c7',
                        color: '#92400e',
                        padding: '12px',
                        borderRadius: '8px',
                        textAlign: 'center',
                        fontSize: '14px',
                        fontWeight: '600'
                      }}>
                        Voting opens on {formatDate(election.startDate)}
                      </div>
                    )}

                    {statusInfo.status === 'completed' && (
                      <div style={{
                        background: '#f3f4f6',
                        color: '#374151',
                        padding: '12px',
                        borderRadius: '8px',
                        textAlign: 'center',
                        fontSize: '14px',
                        fontWeight: '600'
                      }}>
                        Voting ended on {formatDate(election.endDate)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ElectionListPage;