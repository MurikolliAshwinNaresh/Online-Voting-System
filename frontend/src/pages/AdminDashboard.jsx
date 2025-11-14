import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import adminApi from '../services/adminApi';
import electionApi from '../services/electionApi'; // <-- 1. IMPORT electionApi
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';

const AdminDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);

  // --- 2. ADD NEW STATE FOR ELECTIONS ---
  const [allElections, setAllElections] = useState([]);
  const [selectedElectionId, setSelectedElectionId] = useState('');
  // --- END OF NEW STATE ---

  // 3. This effect runs ONCE to load the list of elections
  useEffect(() => {
    const loadElections = async () => {
      setLoading(true);
      try {
        const response = await electionApi.getElections(); // Gets ALL elections
        setAllElections(response.data.elections);
        // If elections exist, set the first one as the default
        if (response.data.elections.length > 0) {
          setSelectedElectionId(response.data.elections[0]._id);
        } else {
          // If no elections, stop loading and show empty state
          setLoading(false);
        }
      } catch (err) {
        setError(err.message);
        setLoading(false);
      }
    };
    loadElections();
  }, []); // Empty array means this runs only once on mount

  // 4. This effect re-runs whenever the selected election or auto-refresh changes
  useEffect(() => {
    
    // Function to fetch stats for the selected election
    const fetchData = async () => {
      if (!selectedElectionId) {
        // Don't fetch if no election is selected
        // Only load recent activity (which is platform-wide)
        try {
           const activityResponse = await adminApi.getRecentActivity(20);
           setRecentActivity(activityResponse.data.recentVotes);
        } catch (err) { setError(err.message); }
        setLoading(false); // Stop loading, as there are no stats to fetch
        return;
      }

      try {
        setLoading(true); // Show loading when switching elections
        setError('');
        
        // Fetch stats for the *specific* election
        const [statsResponse, activityResponse] = await Promise.all([
          adminApi.getDashboardStats(selectedElectionId),
          adminApi.getRecentActivity(20) 
        ]);
        
        setStats(statsResponse.data);
        setRecentActivity(activityResponse.data.recentVotes);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData(); // Fetch data immediately

    // Set up auto-refresh timer
    let interval;
    if (autoRefresh) {
      interval = setInterval(fetchData, 30000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [selectedElectionId, autoRefresh]); // Re-run if these change

  // 5. This effect handles the real-time socket
  useEffect(() => {
    const socket = io('http://localhost:3000');

    socket.on('new_vote', (data) => {
      console.log('Real-time update received!', data);
      
      // *** IMPORTANT ***
      // Only refresh data if the new vote belongs to the
      // election we are currently looking at.
      if (data.electionId === selectedElectionId) {
        console.log('Refetching data for current election...');
        
        // We run a simpler, faster fetch here
        adminApi.getDashboardStats(selectedElectionId)
          .then(res => setStats(res.data))
          .catch(err => setError(err.message));
          
        adminApi.getRecentActivity(20)
          .then(res => setRecentActivity(res.data.recentVotes))
          .catch(err => setError(err.message));
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [selectedElectionId]); // Re-subscribe if the selected election changes


  // (Your handleToggleCandidate, formatDate, formatPercentage functions are all correct)
  // ...

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const formatPercentage = (percentage) => {
    return percentage ? percentage.toFixed(1) : '0.0';
  };


  if (loading && !stats) { // Only show full-page load if stats are not set yet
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
          paddingBottom: '16px',
          flexWrap: 'wrap' // Added for responsiveness
        }}>
          {[
            { id: 'overview', label: '📊 Overview' },
            { id: 'activity', label: '📈 Recent Activity' }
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
          <button
            onClick={() => navigate('/admin/elections')}
            style={{
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              color: 'white',
              border: 'none',
              padding: '12px 24px',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            🗳️ Manage Elections
          </button>
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div>
            {/* --- 6. ADD THE ELECTION SELECTOR --- */}
            <div style={{ 
              marginBottom: '24px', 
              maxWidth: '500px', 
              background: '#f7fafc', 
              padding: '16px',
              borderRadius: '8px',
              border: '1px solid #e2e8f0'
            }}>
              <label htmlFor="electionSelect" style={{ fontWeight: '600', color: '#2d3748', display: 'block', marginBottom: '8px' }}>
                Displaying Stats For:
              </label>
              <select
                id="electionSelect"
                value={selectedElectionId}
                onChange={(e) => setSelectedElectionId(e.target.value)}
                className="form-input"
                style={{ width: '100%' }}
                disabled={loading}
              >
                {allElections.length === 0 ? (
                  <option value="">No elections found</option>
                ) : (
                  allElections.map(election => (
                    <option key={election._id} value={election._id}>
                      {election.title} ({election.status})
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* --- 7. ADD CONDITIONAL RENDERING --- */}
            {loading && (
              <div className="loading-container" style={{ minHeight: '30vh', color: '#4a5568' }}>
                <div className="loading-spinner" style={{ borderTopColor: '#667eea' }}></div>
                <p>Loading election stats...</p>
              </div>
            )}
            
            {!loading && stats && selectedElectionId ? (
              <>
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
                    <h3>Total Votes (This Election)</h3>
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
                    <h3 style={{ marginBottom: '12px', fontSize: '20px' }}>🏆 Current Leader (This Election)</h3>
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
                  <h3 style={{ marginBottom: '20px', color: '#1a202c' }}>📊 Vote Distribution (This Election)</h3>
                  {stats.voteDistribution.length > 0 ? (
                    stats.voteDistribution.map((candidate, index) => (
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
                    ))
                  ) : (
                    <p style={{ color: '#718096', textAlign: 'center' }}>No votes have been cast in this election yet.</p>
                  )}
                </div>
              </>
            ) : (
              // This shows if loading is false but stats are still null (e.g., no elections)
              !loading && (
                <div style={{ 
                  textAlign: 'center', 
                  padding: '48px',
                  background: '#f7fafc',
                  borderRadius: '12px',
                  color: '#718096'
                }}>
                  <div style={{ fontSize: '48px', marginBottom: '16px' }}>🗳️</div>
                  <h3 style={{ marginBottom: '8px' }}>No Election Selected</h3>
                  <p>Create an election or select one from the dropdown to see its stats.</p>
                </div>
              )
            )}
            
          </div>
        )}
        
        {/* Recent Activity Tab */}
        {activeTab === 'activity' && (
          <div>
            <h3 style={{ marginBottom: '24px', color: '#1a202c' }}>📈 Recent Voting Activity (All Elections)</h3>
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
                {recentActivity.length > 0 ? (
                  recentActivity.map((vote, index) => (
                    <div
                      key={vote._id}
                      style={{
                        padding: '16px 24px',
                        borderBottom: index < recentActivity.length - 1 ? '1px solid #e2e8f0' : 'none',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap' // For responsiveness
                      }}
                    >
                      <div style={{ minWidth: '200px', marginBottom: '8px' }}>
                        <div style={{ fontWeight: '600', color: '#1a202c', marginBottom: '4px' }}>
                          {vote.user.firstName} {vote.user.lastName}
                        </div>
                        <div style={{ fontSize: '14px', color: '#718096' }}>
                          {vote.user.email}
                        </div>
                      </div>
                      <div style={{ minWidth: '150px', textAlign: 'center', marginBottom: '8px' }}>
                        <div style={{ fontWeight: '600', color: '#667eea', marginBottom: '4px' }}>
                          {vote.candidate.name}
                        </div>
                        <div style={{ fontSize: '14px', color: '#718096' }}>
                          (Election: {vote.election.title})
                        </div>
                      </div>
                      <div style={{ textAlign: 'right', minWidth: '150px', marginBottom: '8px' }}>
                        <div style={{ fontSize: '14px', color: '#4a5568', marginBottom: '4px' }}>
                          {formatDate(vote.timestamp)}
                        </div>
                        <div style={{ fontSize: '12px', color: '#718096' }}>
                          IP: {vote.ipAddress}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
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