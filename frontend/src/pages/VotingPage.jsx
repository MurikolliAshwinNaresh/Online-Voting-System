import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import voteApi from '../services/voteApi';
import electionApi from '../services/electionApi';

const VotingPage = () => {
  const { electionId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [election, setElection] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [votingStatus, setVotingStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedCandidate, setSelectedCandidate] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [electionResponse, candidatesResponse, statusResponse] = await Promise.all([
        electionApi.getElection(electionId),
        voteApi.getCandidates(electionId),
        voteApi.getVotingStatus(electionId)
      ]);
      
      setElection(electionResponse.data.election);
      setCandidates(candidatesResponse.data.candidates);
      setVotingStatus(statusResponse.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (candidateId) => {
    if (votingStatus?.hasVoted) {
      setError('You have already cast your vote in this election');
      return;
    }

    setVoting(true);
    setError('');
    setSuccess('');

    try {
      const response = await voteApi.castVote(electionId, candidateId);
      setSuccess(response.message);
      setVotingStatus({ hasVoted: true, vote: response.data.vote });
      
      // Update candidate vote count locally
      setCandidates(prev => prev.map(candidate => 
        candidate._id === candidateId 
          ? { ...candidate, voteCount: candidate.voteCount + 1 }
          : candidate
      ));
    } catch (err) {
      setError(err.message);
    } finally {
      setVoting(false);
      setSelectedCandidate(null);
    }
  };

  const confirmVote = (candidate) => {
    setSelectedCandidate(candidate);
  };

  const cancelVote = () => {
    setSelectedCandidate(null);
  };

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading election information...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">🗳️ Cast Your Vote</h1>
          {election && (
            <p style={{ color: '#718096', margin: '4px 0 0 0' }}>
              {election.title}
            </p>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {votingStatus?.hasVoted && (
            <div style={{ 
              background: '#c6f6d5', 
              color: '#2f855a', 
              padding: '8px 16px', 
              borderRadius: '20px',
              fontSize: '14px',
              fontWeight: '600'
            }}>
              ✓ Vote Cast
            </div>
          )}
          <button 
            onClick={() => navigate('/elections')}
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
            ← Back to Elections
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

        {success && (
          <div className="success-message" style={{ marginBottom: '24px' }}>
            {success}
          </div>
        )}

        {/* Election Info */}
        {election && (
          <div style={{ 
            background: '#f0f8ff', 
            border: '1px solid #bee3f8',
            borderRadius: '12px',
            padding: '20px',
            marginBottom: '24px'
          }}>
            <h3 style={{ color: '#2b6cb0', marginBottom: '8px' }}>{election.title}</h3>
            <p style={{ color: '#4a5568', marginBottom: '12px' }}>{election.description}</p>
            <div style={{ 
              display: 'flex',
              gap: '24px',
              fontSize: '14px',
              color: '#718096'
            }}>
              <div>
                <strong>Voting Period:</strong> {new Date(election.startDate).toLocaleDateString()} - {new Date(election.endDate).toLocaleDateString()}
              </div>
              <div>
                <strong>Total Votes:</strong> {election.voteCount || 0}
              </div>
            </div>
          </div>
        )}

        {votingStatus?.hasVoted ? (
          <div style={{ 
            background: '#f0f8ff', 
            border: '2px solid #bee3f8', 
            borderRadius: '16px', 
            padding: '32px',
            textAlign: 'center',
            marginBottom: '32px'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>✅</div>
            <h2 style={{ color: '#2b6cb0', marginBottom: '12px' }}>Thank You for Voting!</h2>
            <p style={{ color: '#4a5568', marginBottom: '16px' }}>
              You have successfully cast your vote in this election for:
            </p>
            <div style={{ 
              background: 'white', 
              padding: '16px', 
              borderRadius: '12px',
              display: 'inline-block',
              minWidth: '200px'
            }}>
              <h3 style={{ color: '#1a202c', marginBottom: '4px' }}>
                {votingStatus.vote?.candidate.name}
              </h3>
              <p style={{ color: '#718096', fontSize: '14px' }}>
                {votingStatus.vote?.candidate.party}
              </p>
            </div>
            <p style={{ color: '#718096', fontSize: '14px', marginTop: '16px' }}>
              Vote cast on: {new Date(votingStatus.vote?.timestamp).toLocaleString()}
            </p>
          </div>
        ) : (
          <div>
            <div style={{ marginBottom: '32px', textAlign: 'center' }}>
              <h2 style={{ color: '#1a202c', marginBottom: '8px' }}>Choose Your Candidate</h2>
              <p style={{ color: '#718096' }}>
                Select a candidate below to cast your vote. You can only vote once per election.
              </p>
            </div>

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
                    border: '2px solid #e2e8f0',
                    borderRadius: '16px',
                    padding: '24px',
                    transition: 'all 0.2s ease',
                    cursor: voting ? 'not-allowed' : 'pointer',
                    opacity: voting ? 0.7 : 1
                  }}
                  className="candidate-card"
                >
                  <div style={{ marginBottom: '16px' }}>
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
                      lineHeight: '1.5'
                    }}>
                      {candidate.description}
                    </p>
                  </div>

                  <div style={{ marginTop: '20px' }}>
                    <button
                      onClick={() => confirmVote(candidate)}
                      disabled={voting}
                      style={{
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        color: 'white',
                        border: 'none',
                        padding: '12px 24px',
                        borderRadius: '8px',
                        fontWeight: '600',
                        cursor: voting ? 'not-allowed' : 'pointer',
                        transition: 'all 0.2s ease',
                        width: '100%'
                      }}
                      onMouseOver={(e) => {
                        if (!voting) {
                          e.target.style.transform = 'translateY(-2px)';
                          e.target.style.boxShadow = '0 8px 20px rgba(102, 126, 234, 0.3)';
                        }
                      }}
                      onMouseOut={(e) => {
                        e.target.style.transform = 'translateY(0)';
                        e.target.style.boxShadow = 'none';
                      }}
                    >
                      Vote for {candidate.name}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {candidates.length === 0 && !loading && (
          <div style={{ 
            textAlign: 'center', 
            padding: '48px',
            color: '#718096'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>🗳️</div>
            <h3 style={{ marginBottom: '8px' }}>No Candidates Available</h3>
            <p>There are currently no candidates available for voting in this election.</p>
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {selectedCandidate && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Confirm Your Vote</h2>
              <p>Are you sure you want to vote for this candidate?</p>
            </div>

            <div style={{ 
              background: '#f7fafc', 
              padding: '20px', 
              borderRadius: '12px',
              margin: '20px 0',
              textAlign: 'center'
            }}>
              <h3 style={{ color: '#1a202c', marginBottom: '4px' }}>
                {selectedCandidate.name}
              </h3>
              <p style={{ color: '#667eea', fontWeight: '600', marginBottom: '8px' }}>
                {selectedCandidate.party}
              </p>
              <p style={{ color: '#4a5568', fontSize: '14px' }}>
                {selectedCandidate.description}
              </p>
            </div>

            <div style={{ 
              background: '#fff5f5', 
              border: '1px solid #fed7d7', 
              borderRadius: '8px', 
              padding: '16px',
              marginBottom: '24px'
            }}>
              <p style={{ color: '#c53030', fontSize: '14px', fontWeight: '600' }}>
                ⚠️ Important: Once you cast your vote, it cannot be changed.
              </p>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="modal-button secondary"
                onClick={cancelVote}
                disabled={voting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="modal-button primary"
                onClick={() => handleVote(selectedCandidate._id)}
                disabled={voting}
              >
                {voting ? (
                  <div className="button-loading">
                    <div className="button-spinner"></div>
                    Casting Vote...
                  </div>
                ) : (
                  'Confirm Vote'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VotingPage;