import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import adminApi from '../services/adminApi';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    fetchData();
    
    // Auto-refresh every 30 seconds if enabled
    let interval;
    if (autoRefresh) {
      interval = setInterval(fetchData, 30000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoRefresh]);

  const fetchData = async () => {
    try {
      setError('');
      const [statsResponse, candidatesResponse, activityResponse] = await Promise.all([
        adminApi.getDashboardStats(),
        adminApi.getCandidatesAdmin(),
        adminApi.getRecentActivity(20)
      ]);
      
      setStats(statsResponse.data);
      setCandidates(candidatesResponse.data.candidates);
      setRecentActivity(activityResponse.data.recentVotes);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleCandidate = async (candidateId) => {
    try {
      await adminApi.toggleCandidateStatus(candidateId);
      // Refresh candidates data
      const response = await adminApi.getCandidatesAdmin();
      setCandidates(response.data.candidates);
    } catch (err) {
      setError(err.message);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const formatPercentage = (percentage) => {
    return percentage ? percentage.toFixed(1) : '0.0';
  };

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1 className="dashboard-title">🔧 Admin Dashboard</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#1a202c' }}>
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            Auto-refresh (30s)
          </label>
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

        {/* Tab Navigation */}
        <div style={{ 
          display: 'flex', 
          gap: '8px', 
          marginBottom: '32px',
          borderBottom: '2px solid #e2e8f0',
          paddingBottom: '16px'
        }}>
          {[
            { id: 'overview', label: '📊 Overview', icon: '📊' },
            { id: 'candidates', label: '👥 Candidates', icon: '👥' },
            { id: 'activity', label: '📈 Recent Activity', icon: '📈' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                background: activeTab === tab.id ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : '#f7fafc',
                color: activeTab === tab.id ? 'white' : '#4a5568',
                border: 'none',
                padding: '12px 24px',
                borderRadius: '8px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && stats && (
          <div>
            {/* Statistics Cards */}
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
              gap: '20px',
              marginBottom: '32px'
            }}>
              <div className="info-card" style={{ background: '#e6fffa', borderColor: '#81e6d9' }}>
                <h3>Total Users</h3>
                <p style={{ fontSize: '24px', fontWeight: '700', color: '#2d3748' }}>
                  {stats.totalUsers}
                </p>
              </div>
              <div className="info-card" style={{ background: '#f0fff4', borderColor: '#9ae6b4' }}>
                <h3>Verified Users</h3>
                <p style={{ fontSize: '24px', fontWeight: '700', color: '#2d3748' }}>
                  {stats.verifiedUsers}
                </p>
              </div>
              <div className="info-card" style={{ background: '#fef5e7', borderColor: '#f6e05e' }}>
                <h3>Total Votes</h3>
                <p style={{ fontSize: '24px', fontWeight: '700', color: '#2d3748' }}>
                  {stats.totalVotes}
                </p>
              </div>
              <div className="info-card" style={{ background: '#e6f3ff', borderColor: '#90cdf4' }}>
                <h3>Participation Rate</h3>
                <p style={{ fontSize: '24px', fontWeight: '700', color: '#2d3748' }}>
                  {stats.participationRate}%
                </p>
              </div>
            </div>

            {/* Current Leader */}
            {stats.currentLeader && (
              <div style={{ 
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                padding: '24px',
                borderRadius: '16px',
                marginBottom: '32px',
                textAlign: 'center'
              }}>
                <h3 style={{ marginBottom: '12px', fontSize: '20px' }}>🏆 Current Leader</h3>
                <h2 style={{ marginBottom: '8px', fontSize: '28px' }}>
                  {stats.currentLeader.candidateName}
                </h2>
                <p style={{ marginBottom: '8px', fontSize: '18px', opacity: 0.9 }}>
                  {stats.currentLeader.party}
                </p>
                <p style={{ fontSize: '24px', fontWeight: '700' }}>
                  {stats.currentLeader.voteCount} votes ({formatPercentage(stats.currentLeader.percentage)}%)
                </p>
              </div>
            )}

            {/* Vote Distribution */}
            <div style={{ 
              background: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '16px',
              padding: '24px'
            }}>
              <h3 style={{ marginBottom: '20px', color: '#1a202c' }}>📊 Vote Distribution</h3>
              {stats.voteDistribution.map((candidate, index) => (
                <div key={index} style={{ marginBottom: '16px' }}>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    marginBottom: '8px'
                  }}>
                    <div>
                      <strong style={{ color: '#1a202c' }}>{candidate.candidateName}</strong>
                      <span style={{ color: '#718096', marginLeft: '8px' }}>
                        ({candidate.party})
                      </span>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <strong style={{ color: '#1a202c' }}>{candidate.voteCount} votes</strong>
                      <div style={{ color: '#718096', fontSize: '14px' }}>
                        {formatPercentage(candidate.percentage)}%
                      </div>
                    </div>
                  </div>
                  <div style={{ 
                    background: '#e2e8f0', 
                    height: '8px', 
                    borderRadius: '4px',
                    overflow: 'hidden'
                  }}>
                    <div style={{ 
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      height: '100%',
                      width: `${candidate.percentage || 0}%`,
                      transition: 'width 0.3s ease'
                    }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Candidates Tab */}
        {activeTab === 'candidates' && (
          <div>
            <h3 style={{ marginBottom: '24px', color: '#1a202c' }}>👥 Manage Candidates</h3>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
              gap: '24px' 
            }}>
              {candidates.map((candidate) => (
                <div
                  key={candidate._id}
                  style={{
                    background: 'white',
                    border: `2px solid ${candidate.isActive ? '#48bb78' : '#e53e3e'}`,
                    borderRadius: '16px',
                    padding: '24px',
                    position: 'relative'
                  }}
                >
                  <div style={{ 
                    position: 'absolute',
                    top: '16px',
                    right: '16px',
                    background: candidate.isActive ? '#48bb78' : '#e53e3e',
                    color: 'white',
                    padding: '4px 12px',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: '600'
                  }}>
                    {candidate.isActive ? 'ACTIVE' : 'INACTIVE'}
                  </div>

                  <h3 style={{ 
                    color: '#1a202c', 
                    fontSize: '20px', 
                    fontWeight: '700',
                    marginBottom: '4px'
                  }}>
                    {candidate.name}
                  </h3>
                  <p style={{ 
                    color: '#667eea', 
                    fontSize: '16px', 
                    fontWeight: '600',
                    marginBottom: '12px'
                  }}>
                    {candidate.party}
                  </p>
                  <p style={{ 
                    color: '#4a5568', 
                    fontSize: '14px', 
                    lineHeight: '1.5',
                    marginBottom: '16px'
                  }}>
                    {candidate.description}
                  </p>

                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    marginBottom: '16px'
                  }}>
                    <div style={{ 
                      background: '#f7fafc', 
                      padding: '8px 12px', 
                      borderRadius: '8px',
                      fontSize: '14px',
                      color: '#4a5568'
                    }}>
                      Votes: <strong>{candidate.voteCount}</strong>
                    </div>
                  </div>

                  <button
                    onClick={() => handleToggleCandidate(candidate._id)}
                    style={{
                      background: candidate.isActive ? '#e53e3e' : '#48bb78',
                      color: 'white',
                      border: 'none',
                      padding: '12px 24px',
                      borderRadius: '8px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      width: '100%',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {candidate.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Activity Tab */}
        {activeTab === 'activity' && (
          <div>
            <h3 style={{ marginBottom: '24px', color: '#1a202c' }}>📈 Recent Voting Activity</h3>
            <div style={{ 
              background: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '16px',
              overflow: 'hidden'
            }}>
              <div style={{ 
                background: '#f7fafc',
                padding: '16px 24px',
                borderBottom: '1px solid #e2e8f0',
                fontWeight: '600',
                color: '#2d3748'
              }}>
                Latest {recentActivity.length} Votes
              </div>
              <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
                {recentActivity.map((vote, index) => (
                  <div
                    key={vote._id}
                    style={{
                      padding: '16px 24px',
                      borderBottom: index < recentActivity.length - 1 ? '1px solid #e2e8f0' : 'none',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: '600', color: '#1a202c', marginBottom: '4px' }}>
                        {vote.user.firstName} {vote.user.lastName}
                      </div>
                      <div style={{ fontSize: '14px', color: '#718096' }}>
                        {vote.user.email}
                      </div>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontWeight: '600', color: '#667eea', marginBottom: '4px' }}>
                        {vote.candidate.name}
                      </div>
                      <div style={{ fontSize: '14px', color: '#718096' }}>
                        {vote.candidate.party}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '14px', color: '#4a5568', marginBottom: '4px' }}>
                        {formatDate(vote.timestamp)}
                      </div>
                      <div style={{ fontSize: '12px', color: '#718096' }}>
                        IP: {vote.ipAddress}
                      </div>
                    </div>
                  </div>
                ))}
                {recentActivity.length === 0 && (
                  <div style={{ 
                    padding: '48px 24px',
                    textAlign: 'center',
                    color: '#718096'
                  }}>
                    No voting activity yet
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;