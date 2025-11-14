import api from './api';

// Get all active candidates for an election
export const getCandidates = async (electionId) => {
  try {
    const response = await api.get(`/vote/${electionId}/candidates`);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch candidates');
  }
};

// Cast a vote for a candidate
export const castVote = async (electionId, candidateId) => {
  try {
    // --- THIS IS THE CRITICAL LINE ---
    // It sends BOTH electionId and candidateId
    const response = await api.post('/vote/cast', { electionId, candidateId });
    // --- END ---
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to cast vote');
  }
};

// Get voting results
export const getResults = async (electionId) => {
  try {
    const response = await api.get(`/vote/${electionId}/results`);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch results');
  }
};

// Get user's voting status for an election
export const getVotingStatus = async (electionId) => {
  try {
    const response = await api.get(`/vote/${electionId}/status`);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch voting status');
  }
};

// Vote API service object
const voteApi = {
  getCandidates,
  castVote,
  getResults,
  getVotingStatus
};

export default voteApi;