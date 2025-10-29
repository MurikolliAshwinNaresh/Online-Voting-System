import api from './api';

// Get all active candidates
export const getCandidates = async () => {
  try {
    const response = await api.get('/vote/candidates');
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch candidates');
  }
};

// Cast a vote for a candidate
export const castVote = async (candidateId) => {
  try {
    const response = await api.post('/vote/cast', { candidateId });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to cast vote');
  }
};

// Get voting results
export const getResults = async () => {
  try {
    const response = await api.get('/vote/results');
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch results');
  }
};

// Get user's voting status
export const getVotingStatus = async () => {
  try {
    const response = await api.get('/vote/status');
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