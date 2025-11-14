import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import electionApi from '../services/electionApi';

const ManageCandidatesPage = () => {
  const { electionId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [election, setElection] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(null);

  const [newCandidate, setNewCandidate] = useState({
    name: '',
    party: '',
    description: '',
    imageUrl: ''
  });

  useEffect(() => {
    fetchElectionAndCandidates();
  }, [electionId]);

  const fetchElectionAndCandidates = async () => {
    try {
      setLoading(true);
      const response = await electionApi.getElectionCandidates(electionId);
      setElection(response.data.election);
      setCandidates(response.data.candidates);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddCandidate = async (e) => {
    e.preventDefault();
    setAddLoading(true);
    setError('');

    try {
      await electionApi.addCandidateToElection(electionId, newCandidate);
      setShowAddModal(false);
      setNewCandidate({ name: '', party: '', description: '', imageUrl: '' });
      await fetchElectionAndCandidates();
    } catch (err) {
      setError(err.message);
    } finally {
      setAddLoading(false);
    }
  };

  const handleDeleteCandidate = async (candidateId, candidateName) => {
    if (!window.confirm(`Are you sure you want to delete "${candidateName}"? This will also delete all votes for this candidate. This action cannot be undone.`)) {
      return;
    }

    setDeleteLoading(candidateId);
    try {
      await electionApi.deleteCandidateFromElection(electionId, candidateId);
      await fetchElectionAndCandidates();
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleteLoading(null);
    }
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

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading election and candidates...</p>
        </div>
      </div>
    );
  }

  if (!election) {
    return (
      <div className="dashboard-container">
        <div className="dashboard-content">
          <div className="error-message">
            Election not found
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">👥 Manage Candidates</h1>
          <p style={{ color: '#718096', margin: '4px 0 0 0' }}>
            {election.title}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button 
            onClick={() => setShowAddModal(true)}
            style={{
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              color: 'white',
              border: 'none',
              padding: '10px 20px',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            + Add Candidate
          </button>
          <button 
            onClick={() => navigate('/admin/elections')}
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
        </div>
      </div>

      <div className="dashboard-content">
        {error && (
          <div className="error-message" style={{ marginBottom: '24px' }}>
            {error}
          </div>
        )}

        {/* Election Info */}
        <div style={{ 
          background: '#f0f8ff', 
          border: '1px solid #bee3f8',
          borderRadius: '12px',
          padding: '20px',
          marginBottom: '32px'
        }}>
          <h3 style={{ color: '#2b6cb0', marginBottom: '12px' }}>Election Details</h3>
          <div style={{ 
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px',
            color: '#4a5568'
          }}>
            <div>
              <strong>Start:</strong> {formatDate(election.startDate)}
            </div>
            <div>
              <strong>End:</strong> {formatDate(election.endDate)}
            </div>
            <div>
              <strong>Status:</strong> {election.status}
            </div>
            <div>
              <strong>Total Votes:</strong> {election.voteCount || 0}
            </div>
          </div>
          <p style={{ color: '#4a5568', marginTop: '12px', marginBottom: 0 }}>
            {election.description}
          </p>
        </div>

        {candidates.length === 0 ? (
          <div style={{ 
            textAlign: 'center', 
            padding: '48px',
            color: '#718096'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>👥</div>
            <h3 style={{ marginBottom: '8px' }}>No Candidates Added</h3>
            <p>Add candidates to this election to allow voting.</p>
            <button 
              onClick={() => setShowAddModal(true)}
              style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                padding: '12px 24px',
                borderRadius: '8px',
                fontWeight: '600',
                cursor: 'pointer',
                marginTop: '16px'
              }}
            >
              Add First Candidate
            </button>
          </div>
        ) : (
          <div>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: '24px'
            }}>
              <h3 style={{ color: '#1a202c', margin: 0 }}>
                Candidates ({candidates.length})
              </h3>
            </div>

            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', 
              gap: '24px' 
            }}>
              {candidates.map((candidate) => (
                <div
                  key={candidate._id}
                  style={{
                    background: 'white',
                    border: `2px solid ${candidate.isActive ? '#10b981' : '#ef4444'}`,
                    borderRadius: '16px',
                    padding: '24px',
                    position: 'relative'
                  }}
                >
                  <div style={{ 
                    position: 'absolute',
                    top: '16px',
                    right: '16px',
                    background: candidate.isActive ? '#10b981' : '#ef4444',
                    color: 'white',
                    padding: '4px 12px',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: '600'
                  }}>
                    {candidate.isActive ? 'ACTIVE' : 'INACTIVE'}
                  </div>

                  {candidate.imageUrl && (
                    <div style={{ marginBottom: '16px', textAlign: 'center' }}>
                      <img
                        src={candidate.imageUrl}
                        alt={candidate.name}
                        style={{
                          width: '80px',
                          height: '80px',
                          borderRadius: '50%',
                          objectFit: 'cover',
                          border: '3px solid #e2e8f0'
                        }}
                      />
                    </div>
                  )}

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
                      Votes: <strong>{candidate.voteCount || 0}</strong>
                    </div>
                  </div>

                  <button
                    onClick={() => handleDeleteCandidate(candidate._id, candidate.name)}
                    disabled={deleteLoading === candidate._id}
                    style={{
                      background: '#ef4444',
                      color: 'white',
                      border: 'none',
                      padding: '12px 24px',
                      borderRadius: '8px',
                      fontWeight: '600',
                      cursor: deleteLoading === candidate._id ? 'not-allowed' : 'pointer',
                      width: '100%',
                      opacity: deleteLoading === candidate._id ? 0.6 : 1
                    }}
                  >
                    {deleteLoading === candidate._id ? 'Deleting...' : 'Delete Candidate'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Add Candidate Modal */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h2>Add New Candidate</h2>
              <p>Add a candidate to {election.title}</p>
            </div>

            <form onSubmit={handleAddCandidate}>
              <div className="form-group">
                <label htmlFor="name">Candidate Name</label>
                <input
                  type="text"
                  id="name"
                  value={newCandidate.name}
                  onChange={(e) => setNewCandidate(prev => ({ ...prev, name: e.target.value }))}
                  className="form-input"
                  placeholder="e.g., John Smith"
                  required
                  maxLength="100"
                />
              </div>

              <div className="form-group">
                <label htmlFor="party">Party Name</label>
                <input
                  type="text"
                  id="party"
                  value={newCandidate.party}
                  onChange={(e) => setNewCandidate(prev => ({ ...prev, party: e.target.value }))}
                  className="form-input"
                  placeholder="e.g., Democratic Party"
                  required
                  maxLength="50"
                />
              </div>

              <div className="form-group">
                <label htmlFor="description">Description</label>
                <textarea
                  id="description"
                  value={newCandidate.description}
                  onChange={(e) => setNewCandidate(prev => ({ ...prev, description: e.target.value }))}
                  className="form-input"
                  placeholder="Brief description of the candidate's background and platform"
                  required
                  maxLength="500"
                  rows="3"
                  style={{ resize: 'vertical', minHeight: '80px' }}
                />
              </div>

              <div className="form-group">
                <label htmlFor="imageUrl">Image URL (Optional)</label>
                <input
                  type="url"
                  id="imageUrl"
                  value={newCandidate.imageUrl}
                  onChange={(e) => setNewCandidate(prev => ({ ...prev, imageUrl: e.target.value }))}
                  className="form-input"
                  placeholder="https://example.com/candidate-photo.jpg"
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="modal-button secondary"
                  onClick={() => {
                    setShowAddModal(false);
                    setNewCandidate({ name: '', party: '', description: '', imageUrl: '' });
                  }}
                  disabled={addLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="modal-button primary"
                  disabled={addLoading}
                >
                  {addLoading ? (
                    <div className="button-loading">
                      <div className="button-spinner"></div>
                      Adding...
                    </div>
                  ) : (
                    'Add Candidate'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageCandidatesPage;