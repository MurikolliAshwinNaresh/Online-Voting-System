import api from './api';

// Get all elections (admin)
export const getElections = async () => {
  try {
    const response = await api.get('/election');
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch elections');
  }
};

// Get active elections (voters)
export const getActiveElections = async () => {
  try {
    const response = await api.get('/election/active');
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch active elections');
  }
};

// Get single election
export const getElection = async (electionId) => {
  try {
    const response = await api.get(`/election/${electionId}`);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch election');
  }
};

// Create election
export const createElection = async (electionData) => {
  try {
    const response = await api.post('/election', electionData);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to create election');
  }
};

// Update election
export const updateElection = async (electionId, electionData) => {
  try {
    const response = await api.put(`/election/${electionId}`, electionData);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to update election');
  }
};

// Delete election
export const deleteElection = async (electionId) => {
  try {
    const response = await api.delete(`/election/${electionId}`);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to delete election');
  }
};

// Get election candidates
export const getElectionCandidates = async (electionId) => {
  try {
    const response = await api.get(`/election/${electionId}/candidates`);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch candidates');
  }
};

// Add candidate to election
export const addCandidateToElection = async (electionId, candidateData) => {
  try {
    const response = await api.post(`/election/${electionId}/candidates`, candidateData);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to add candidate');
  }
};

// Delete candidate from election
export const deleteCandidateFromElection = async (electionId, candidateId) => {
  try {
    const response = await api.delete(`/election/${electionId}/candidates/${candidateId}`);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to delete candidate');
  }
};

// Election API service object
const electionApi = {
  getElections,
  getActiveElections,
  getElection,
  createElection,
  updateElection,
  deleteElection,
  getElectionCandidates,
  addCandidateToElection,
  deleteCandidateFromElection
};

export default electionApi;