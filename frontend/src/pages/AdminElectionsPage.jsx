import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import electionApi from '../services/electionApi';

const AdminElectionsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [elections, setElections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(null);

  const [newElection, setNewElection] = useState({
    title: '',
    description: '',
    startDate: '',
    endDate: ''
  });

  useEffect(() => {
    fetchElections();
  }, []);

  const fetchElections = async () => {
    try {
      setLoading(true);
      const response = await electionApi.getElections();
      setElections(response.data.elections);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateElection = async (e) => {
    e.preventDefault();
    setCreateLoading(true);
    setError('');

    try {
      await electionApi.createElection(newElection);
      setShowCreateModal(false);
      setNewElection({ title: '', description: '', startDate: '', endDate: '' });
      await fetchElections();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreateLoading(false);
    }
  };

  const handleDeleteElection = async (electionId, electionTitle) => {
    if (!window.confirm(`Are you sure you want to delete "${electionTitle}"? This will also delete all candidates and votes associated with this election. This action cannot be undone.`)) {
      return;
    }

    setDeleteLoading(electionId);
    try {
      await electionApi.deleteElection(electionId);
      await fetchElections();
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

  const getElectionStatus = (election) => {
    const now = new Date();
    const start = new Date(election.startDate);
    const end = new Date(election.endDate);

    if (election.status === 'draft') return { status: 'draft', color: '#6b7280', text: 'Draft' };
    if (election.status === 'cancelled') return { status: 'cancelled', color: '#ef4444', text: 'Cancelled' };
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
        <h1 className="dashboard-title">🗳️ Manage Elections</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button 
            onClick={() => setShowCreateModal(true)}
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
            + Create Election
          </button>
          <button 
            onClick={() => navigate('/admin')}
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
            ← Back to Admin
          </button>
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
            <h3 style={{ marginBottom: '8px' }}>No Elections Created</h3>
            <p>Create your first election to get started.</p>
            <button 
              onClick={() => setShowCreateModal(true)}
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
              Create First Election
            </button>
          </div>
        ) : (
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', 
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
                    transition: 'all 0.2s ease'
                  }}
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
                    marginBottom: '16px'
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
                    marginBottom: '20px'
                  }}>
                    <div style={{ fontSize: '14px', color: '#718096' }}>
                      Candidates: <strong>{election.candidateCount || 0}</strong>
                    </div>
                    <div style={{ fontSize: '14px', color: '#718096' }}>
                      Votes: <strong>{election.voteCount || 0}</strong>
                    </div>
                    <div style={{ fontSize: '14px', color: '#718096' }}>
                      Created by: <strong>{election.createdBy?.firstName} {election.createdBy?.lastName}</strong>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '12px' }}>
                    <button
                      onClick={() => navigate(`/admin/elections/${election._id}`)}
                      style={{
                        flex: 1,
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        color: 'white',
                        border: 'none',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      Manage Candidates
                    </button>
                    <button
                      onClick={() => handleDeleteElection(election._id, election.title)}
                      disabled={deleteLoading === election._id}
                      style={{
                        background: '#ef4444',
                        color: 'white',
                        border: 'none',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        fontWeight: '600',
                        cursor: deleteLoading === election._id ? 'not-allowed' : 'pointer',
                        opacity: deleteLoading === election._id ? 0.6 : 1
                      }}
                    >
                      {deleteLoading === election._id ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Election Modal */}
      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h2>Create New Election</h2>
              <p>Set up a new election with candidates and voting periods</p>
            </div>

            <form onSubmit={handleCreateElection}>
              <div className="form-group">
                <label htmlFor="title">Election Title</label>
                <input
                  type="text"
                  id="title"
                  value={newElection.title}
                  onChange={(e) => setNewElection(prev => ({ ...prev, title: e.target.value }))}
                  className="form-input"
                  placeholder="e.g., Presidential Election 2024"
                  required
                  maxLength="200"
                />
              </div>

              <div className="form-group">
                <label htmlFor="description">Description</label>
                <textarea
                  id="description"
                  value={newElection.description}
                  onChange={(e) => setNewElection(prev => ({ ...prev, description: e.target.value }))}
                  className="form-input"
                  placeholder="Describe the purpose and scope of this election"
                  required
                  maxLength="1000"
                  rows="3"
                  style={{ resize: 'vertical', minHeight: '80px' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '16px' }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label htmlFor="startDate">Start Date & Time</label>
                  <input
                    type="datetime-local"
                    id="startDate"
                    value={newElection.startDate}
                    onChange={(e) => setNewElection(prev => ({ ...prev, startDate: e.target.value }))}
                    className="form-input"
                    required
                  />
                </div>

                <div className="form-group" style={{ flex: 1 }}>
                  <label htmlFor="endDate">End Date & Time</label>
                  <input
                    type="datetime-local"
                    id="endDate"
                    value={newElection.endDate}
                    onChange={(e) => setNewElection(prev => ({ ...prev, endDate: e.target.value }))}
                    className="form-input"
                    required
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="modal-button secondary"
                  onClick={() => {
                    setShowCreateModal(false);
                    setNewElection({ title: '', description: '', startDate: '', endDate: '' });
                  }}
                  disabled={createLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="modal-button primary"
                  disabled={createLoading}
                >
                  {createLoading ? (
                    <div className="button-loading">
                      <div className="button-spinner"></div>
                      Creating...
                    </div>
                  ) : (
                    'Create Election'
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

export default AdminElectionsPage;